import { getApps, initializeApp, cert, App } from "firebase-admin/app";
import { getFirestore, initializeFirestore, Firestore } from "firebase-admin/firestore";
import type { Auth } from "firebase-admin/auth";

function normalizePrivateKey(raw?: string): string | undefined {
  if (!raw) return undefined;
  let cleaned = raw.trim();
  // Remove aspas extras caso tenha sido colado do .env.local na Vercel com "..." ou '...'
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1);
  }
  cleaned = cleaned.replace(/\\n/g, "\n").replace(/\r\n/g, "\n").trim();
  return cleaned || undefined;
}

let app: App | null = null;
let firestoreInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let initializedWithCert = false;

try {
  if (!getApps().length) {
    const projectId = process.env.FIREBASE_PROJECT_ID?.trim().replace(/^["']|["']$/g, "");
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim().replace(/^["']|["']$/g, "");
    const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);

    if (projectId && clientEmail && privateKey && privateKey.includes("BEGIN")) {
      app = initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
      initializedWithCert = true;
    } else {
      app = initializeApp({
        projectId:
          projectId ||
          process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim().replace(/^["']|["']$/g, "") ||
          "demo-project",
      });
    }

    // Usa transporte HTTP/REST (preferRest) para evitar erros de gRPC/.proto em serverless (Vercel)
    firestoreInstance = initializeFirestore(app, { preferRest: true });
  } else {
    app = getApps()[0];
    initializedWithCert = Boolean(
      process.env.FIREBASE_PROJECT_ID &&
        process.env.FIREBASE_CLIENT_EMAIL &&
        process.env.FIREBASE_PRIVATE_KEY
    );
    firestoreInstance = getFirestore(app);
  }
} catch (err) {
  console.error("Falha ao inicializar Firebase Admin SDK (seguindo em modo fallback):", err);
}

/**
 * Carrega firebase-admin/auth sob demanda (lazy) para evitar que jwks-rsa/jose (ESM)
 * seja carregado nas rotas de Meta OAuth / Firestore em Node 20 na Vercel.
 */
export async function getAdminAuth(): Promise<Auth> {
  if (!authInstance) {
    if (!app) {
      throw new Error("Firebase Admin App não inicializado.");
    }
    const { getAuth } = await import("firebase-admin/auth");
    authInstance = getAuth(app);
  }
  return authInstance;
}

export const isFirebaseAdminReady: boolean = Boolean(initializedWithCert && firestoreInstance);
export const adminDb: Firestore = firestoreInstance as Firestore;
