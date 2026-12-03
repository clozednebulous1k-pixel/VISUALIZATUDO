import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { adminDb, isFirebaseAdminReady } from "@/lib/firebase/admin";
import { formatAdAccountId } from "@/services/metaAdsService";

export interface ConnectedAdAccountRecord {
  id: string;
  name: string;
  adAccountId: string;
  active: boolean;
  currency?: string;
  timezone?: string;
  businessName?: string;
  connectedVia: "oauth" | "manual";
  connectedByName?: string;
  connectedByFbId?: string;
  accessToken?: string;
  tokenExpiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type PublicConnectedAdAccount = Omit<ConnectedAdAccountRecord, "accessToken"> & {
  hasCustomToken: boolean;
};

export interface PendingOAuthAdAccount {
  id: string;
  accountId: string;
  name: string;
  active: boolean;
  currency?: string;
  timezone?: string;
  businessName?: string;
}

export interface PendingOAuthSession {
  sessionId: string;
  fbUserId: string;
  fbUserName: string;
  accessToken: string;
  tokenExpiresAt?: string;
  accounts: PendingOAuthAdAccount[];
  createdAt: number;
  expiresAt: number;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const ACCOUNTS_FILE = path.join(DATA_DIR, "connected-accounts.json");
const PENDING_FILE = path.join(DATA_DIR, "oauth-pending.json");
const FIRESTORE_COLLECTION = "meta_connected_accounts";
const FIRESTORE_PENDING_COLLECTION = "meta_oauth_pending";
const PENDING_TTL_MS = 15 * 60 * 1000; // 15 minutes

function hasFirebaseAdminConfig(): boolean {
  return isFirebaseAdminReady && Boolean(adminDb);
}

function withTimeout<T>(promise: Promise<T>, ms = 8000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout após ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile<T>(filePath: string, data: T): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch {
    // Ignora falha em ambientes serverless somente-leitura
  }
}

export function toPublicAccount(record: ConnectedAdAccountRecord): PublicConnectedAdAccount {
  const { accessToken, ...rest } = record;
  return {
    ...rest,
    hasCustomToken: Boolean(accessToken),
  };
}

const ACCOUNTS_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos (protege a cota do Firebase Spark)
const globalAccountsCache = globalThis as unknown as {
  __connectedAccountsCache?: { items: ConnectedAdAccountRecord[]; expiresAt: number };
};

function invalidateAccountsCache() {
  globalAccountsCache.__connectedAccountsCache = undefined;
}

export async function listConnectedAccounts(forceRefresh = false): Promise<ConnectedAdAccountRecord[]> {
  if (
    !forceRefresh &&
    globalAccountsCache.__connectedAccountsCache &&
    globalAccountsCache.__connectedAccountsCache.expiresAt > Date.now()
  ) {
    return globalAccountsCache.__connectedAccountsCache.items;
  }

  const localMap = new Map<string, ConnectedAdAccountRecord>();
  const localRecords = readJsonFile<ConnectedAdAccountRecord[]>(ACCOUNTS_FILE, []);
  for (const item of localRecords) {
    localMap.set(formatAdAccountId(item.adAccountId), item);
  }

  if (hasFirebaseAdminConfig()) {
    try {
      const snap = await withTimeout(adminDb.collection(FIRESTORE_COLLECTION).limit(200).get());
      for (const doc of snap.docs) {
        const data = doc.data() as ConnectedAdAccountRecord;
        if (data?.adAccountId) {
          localMap.set(formatAdAccountId(data.adAccountId), {
            ...data,
            id: formatAdAccountId(data.adAccountId),
            adAccountId: formatAdAccountId(data.adAccountId),
          });
        }
      }
    } catch (err) {
      console.warn("Firestore read fallback (usando armazenamento local):", err);
    }
  }

  const items = Array.from(localMap.values()).sort((a, b) =>
    (b.updatedAt || b.createdAt || "").localeCompare(a.updatedAt || a.createdAt || "")
  );

  globalAccountsCache.__connectedAccountsCache = {
    items,
    expiresAt: Date.now() + ACCOUNTS_CACHE_TTL_MS,
  };

  return items;
}

export async function upsertConnectedAccount(
  input: Omit<ConnectedAdAccountRecord, "id" | "createdAt" | "updatedAt"> & {
    createdAt?: string;
  }
): Promise<ConnectedAdAccountRecord> {
  const normalizedId = formatAdAccountId(input.adAccountId);
  const now = new Date().toISOString();

  const existingList = readJsonFile<ConnectedAdAccountRecord[]>(ACCOUNTS_FILE, []);
  const existing = existingList.find((a) => formatAdAccountId(a.adAccountId) === normalizedId);

  const record: ConnectedAdAccountRecord = {
    ...existing,
    ...input,
    id: normalizedId,
    adAccountId: normalizedId,
    accessToken: input.accessToken ?? existing?.accessToken,
    createdAt: existing?.createdAt || input.createdAt || now,
    updatedAt: now,
  };

  const nextList = existingList.filter((a) => formatAdAccountId(a.adAccountId) !== normalizedId);
  nextList.unshift(record);
  writeJsonFile(ACCOUNTS_FILE, nextList);

  if (hasFirebaseAdminConfig()) {
    try {
      // Remove campos undefined para o Firestore
      const firestorePayload = Object.fromEntries(
        Object.entries(record).filter(([, value]) => value !== undefined)
      );
      await withTimeout(
        adminDb.collection(FIRESTORE_COLLECTION).doc(normalizedId).set(firestorePayload, {
          merge: true,
        })
      );
    } catch (err) {
      console.warn("Firestore write fallback (salvo localmente):", err);
    }
  }

  invalidateAccountsCache();
  return record;
}

export async function removeConnectedAccount(adAccountId: string): Promise<void> {
  const normalizedId = formatAdAccountId(adAccountId);

  const existingList = readJsonFile<ConnectedAdAccountRecord[]>(ACCOUNTS_FILE, []);
  const nextList = existingList.filter((a) => formatAdAccountId(a.adAccountId) !== normalizedId);
  writeJsonFile(ACCOUNTS_FILE, nextList);

  if (hasFirebaseAdminConfig()) {
    try {
      await withTimeout(adminDb.collection(FIRESTORE_COLLECTION).doc(normalizedId).delete());
    } catch (err) {
      console.warn("Firestore delete fallback:", err);
    }
  }
  invalidateAccountsCache();
}

export async function getConnectedAccountById(
  adAccountId: string
): Promise<ConnectedAdAccountRecord | null> {
  const normalizedId = formatAdAccountId(adAccountId);
  const accounts = await listConnectedAccounts();
  return accounts.find((a) => formatAdAccountId(a.adAccountId) === normalizedId) || null;
}

/**
 * Resolve qual token da Meta usar para consultar uma conta de anúncios específica:
 * 1. Token próprio da conta (conectado via OAuth do cliente ou informado manualmente)
 * 2. Fallback para o META_ACCESS_TOKEN global do servidor (.env.local)
 */
export async function resolveTokenForAccount(adAccountId: string): Promise<string | null> {
  const account = await getConnectedAccountById(adAccountId);
  if (account?.accessToken) {
    return account.accessToken;
  }
  return process.env.META_ACCESS_TOKEN || null;
}

// ==========================================
// SESSÕES TEMPORÁRIAS DE OAUTH (SELEÇÃO DE CONTAS)
// ==========================================

const globalPendingStore = globalThis as unknown as {
  __metaOAuthPending?: Map<string, PendingOAuthSession>;
};

function getPendingMemoryMap(): Map<string, PendingOAuthSession> {
  if (!globalPendingStore.__metaOAuthPending) {
    globalPendingStore.__metaOAuthPending = new Map<string, PendingOAuthSession>();
  }
  return globalPendingStore.__metaOAuthPending;
}

function loadPendingSessions(): Record<string, PendingOAuthSession> {
  const now = Date.now();
  const fromDisk = readJsonFile<Record<string, PendingOAuthSession>>(PENDING_FILE, {});
  const mem = getPendingMemoryMap();

  const merged: Record<string, PendingOAuthSession> = {};
  for (const [id, session] of Object.entries(fromDisk)) {
    if (session && session.expiresAt > now) {
      merged[id] = session;
      mem.set(id, session);
    }
  }
  for (const [id, session] of mem.entries()) {
    if (session && session.expiresAt > now) {
      merged[id] = session;
    } else {
      mem.delete(id);
    }
  }
  return merged;
}

export async function createPendingOAuthSession(
  payload: Omit<PendingOAuthSession, "sessionId" | "createdAt" | "expiresAt">
): Promise<PendingOAuthSession> {
  const sessionId = crypto.randomBytes(24).toString("hex");
  const now = Date.now();
  const session: PendingOAuthSession = {
    ...payload,
    sessionId,
    createdAt: now,
    expiresAt: now + PENDING_TTL_MS,
  };

  const all = loadPendingSessions();
  all[sessionId] = session;
  getPendingMemoryMap().set(sessionId, session);
  writeJsonFile(PENDING_FILE, all);

  if (hasFirebaseAdminConfig()) {
    try {
      const firestorePayload = Object.fromEntries(
        Object.entries(session).filter(([, value]) => value !== undefined)
      );
      await withTimeout(
        adminDb.collection(FIRESTORE_PENDING_COLLECTION).doc(sessionId).set(firestorePayload)
      );
    } catch (err) {
      console.warn("Firestore pending OAuth write fallback:", err);
    }
  }

  return session;
}

export async function getPendingOAuthSession(
  sessionId: string
): Promise<PendingOAuthSession | null> {
  if (!sessionId) return null;

  const all = loadPendingSessions();
  let session: PendingOAuthSession | undefined = all[sessionId];

  if (!session && hasFirebaseAdminConfig()) {
    try {
      const doc = await withTimeout(
        adminDb.collection(FIRESTORE_PENDING_COLLECTION).doc(sessionId).get()
      );
      if (doc.exists) {
        session = doc.data() as PendingOAuthSession;
      }
    } catch (err) {
      console.warn("Firestore pending OAuth read fallback:", err);
    }
  }

  if (!session || session.expiresAt <= Date.now()) {
    return null;
  }
  return session;
}

export async function deletePendingOAuthSession(sessionId: string): Promise<void> {
  if (!sessionId) return;
  const all = loadPendingSessions();
  delete all[sessionId];
  getPendingMemoryMap().delete(sessionId);
  writeJsonFile(PENDING_FILE, all);

  if (hasFirebaseAdminConfig()) {
    try {
      await withTimeout(adminDb.collection(FIRESTORE_PENDING_COLLECTION).doc(sessionId).delete());
    } catch (err) {
      console.warn("Firestore pending OAuth delete fallback:", err);
    }
  }
}
