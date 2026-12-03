import crypto from "node:crypto";
import type { NextRequest } from "next/server";

export const META_API_VERSION = process.env.META_API_VERSION || "v21.0";
export const META_GRAPH_BASE = `https://graph.facebook.com/${META_API_VERSION}`;
export const META_OAUTH_STATE_COOKIE = "meta_oauth_state";
export const META_OAUTH_SESSION_COOKIE = "meta_oauth_session";
export const META_OAUTH_PAYLOAD_COOKIE = "meta_oauth_payload";
export const META_OAUTH_TOKEN_COOKIE = "meta_oauth_token";
export const META_CONNECTED_COOKIE = "meta_connected_accounts";

export interface OAuthTokenCookieData {
  fbUserId: string;
  fbUserName: string;
  accessToken: string;
  tokenExpiresAt?: string;
  expiresAt: number;
}

function getCookieCipherKey(): Buffer {
  const secret =
    process.env.META_APP_SECRET?.trim() ||
    process.env.FIREBASE_PRIVATE_KEY?.trim() ||
    "visualizatudo-oauth-fallback-key";
  return crypto.createHash("sha256").update(secret).digest();
}

export function encryptOAuthCookiePayload(data: unknown): string | null {
  try {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", getCookieCipherKey(), iv);
    const plaintext = Buffer.from(JSON.stringify(data), "utf-8");
    const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const tag = cipher.getAuthTag();
    const packed = Buffer.concat([iv, tag, encrypted]).toString("base64url");
    // Respeita limite de 4KB de cookies HTTP
    return packed.length <= 3600 ? packed : null;
  } catch {
    return null;
  }
}

export interface ConnectedCookieAccount {
  id: string;
  name: string;
  adAccountId: string;
  active: boolean;
  currency?: string;
  timezone?: string;
  businessName?: string;
  connectedVia: "oauth" | "manual";
  connectedByName?: string;
  accessToken?: string;
  tokenExpiresAt?: string;
  createdAt: string;
}

export function readCookieFromRequest(request: NextRequest | Request, name: string): string | undefined {
  if ("cookies" in request && typeof (request as NextRequest).cookies?.get === "function") {
    return (request as NextRequest).cookies.get(name)?.value;
  }
  const cookieHeader = request.headers.get("cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return undefined;
}

export function readConnectedAccountsCookie(
  request: NextRequest | Request
): ConnectedCookieAccount[] {
  const raw = readCookieFromRequest(request, META_CONNECTED_COOKIE);
  if (!raw) return [];
  const parsed = decryptOAuthCookiePayload<ConnectedCookieAccount[]>(raw);
  return Array.isArray(parsed) ? parsed : [];
}

export function decryptOAuthCookiePayload<T>(packed?: string): T | null {
  if (!packed) return null;
  try {
    const buf = Buffer.from(packed, "base64url");
    if (buf.length < 28) return null;
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const encrypted = buf.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", getCookieCipherKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf-8");
    return JSON.parse(decrypted) as T;
  } catch {
    return null;
  }
}

export interface ReportSharePayload {
  adAccountId: string;
  accountName: string;
  iat: number;
}

/**
 * Gera um token assinado (HMAC-SHA256) somente-leitura para compartilhar o relatório
 * de uma conta de anúncios específica sem expor tokens da Meta nem precisar gravar no Firestore.
 */
export function createReportShareToken(params: {
  adAccountId: string;
  accountName: string;
}): string {
  const payloadObj = {
    a: params.adAccountId,
    n: params.accountName.slice(0, 80),
    iat: Date.now(),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payloadObj), "utf-8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getCookieCipherKey())
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${sig}`;
}

export function verifyReportShareToken(token?: string | null): ReportSharePayload | null {
  if (!token || !token.includes(".")) return null;
  try {
    const [encodedPayload, providedSig] = token.split(".");
    if (!encodedPayload || !providedSig) return null;
    const expectedSig = crypto
      .createHmac("sha256", getCookieCipherKey())
      .update(encodedPayload)
      .digest("base64url");

    const a = Buffer.from(providedSig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const parsed = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf-8"));
    if (!parsed?.a) return null;

    return {
      adAccountId: String(parsed.a),
      accountName: String(parsed.n || parsed.a),
      iat: Number(parsed.iat || 0),
    };
  } catch {
    return null;
  }
}

function normalizeOrigin(raw?: string): string {
  if (!raw) return "";
  const cleaned = raw.trim().replace(/^["']|["']$/g, "").replace(/\/+$/, "");
  if (!cleaned) return "";
  if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
    return cleaned;
  }
  return `https://${cleaned}`;
}

export function getMetaOAuthConfig(request?: NextRequest | Request) {
  const appId = process.env.META_APP_ID?.trim().replace(/^["']|["']$/g, "") || "";
  const appSecret = process.env.META_APP_SECRET?.trim().replace(/^["']|["']$/g, "") || "";
  const scopes =
    process.env.META_OAUTH_SCOPES?.trim().replace(/^["']|["']$/g, "") || "ads_read";

  let origin = normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL);
  if (request) {
    const reqUrl = new URL(request.url);
    if (reqUrl.origin && reqUrl.origin !== "null") {
      origin = reqUrl.origin;
    }
  }
  if (!origin) {
    origin = "http://localhost:3000";
  }

  const redirectUri = `${origin}/api/meta/oauth/callback`;

  return {
    appId,
    appSecret,
    scopes,
    origin,
    redirectUri,
    configured: Boolean(appId && appSecret),
  };
}

export async function exchangeCodeForLongLivedToken(params: {
  code: string;
  appId: string;
  appSecret: string;
  redirectUri: string;
}): Promise<{ accessToken: string; expiresAt?: string }> {
  const shortUrl = new URL(`${META_GRAPH_BASE}/oauth/access_token`);
  shortUrl.searchParams.set("client_id", params.appId);
  shortUrl.searchParams.set("client_secret", params.appSecret);
  shortUrl.searchParams.set("redirect_uri", params.redirectUri);
  shortUrl.searchParams.set("code", params.code);

  const shortRes = await fetch(shortUrl.toString(), { cache: "no-store" });
  const shortJson = await shortRes.json();

  if (!shortRes.ok || shortJson.error || !shortJson.access_token) {
    throw new Error(
      shortJson?.error?.message || "Falha ao trocar o código OAuth por token na Meta."
    );
  }

  let accessToken: string = shortJson.access_token;
  let expiresInSeconds: number | undefined =
    typeof shortJson.expires_in === "number" ? shortJson.expires_in : undefined;

  // Tenta estender para token de longa duração (~60 dias)
  try {
    const longUrl = new URL(`${META_GRAPH_BASE}/oauth/access_token`);
    longUrl.searchParams.set("grant_type", "fb_exchange_token");
    longUrl.searchParams.set("client_id", params.appId);
    longUrl.searchParams.set("client_secret", params.appSecret);
    longUrl.searchParams.set("fb_exchange_token", accessToken);

    const longRes = await fetch(longUrl.toString(), { cache: "no-store" });
    const longJson = await longRes.json();
    if (longRes.ok && longJson.access_token) {
      accessToken = longJson.access_token;
      if (typeof longJson.expires_in === "number") {
        expiresInSeconds = longJson.expires_in;
      }
    }
  } catch (err) {
    console.warn("Não foi possível estender o token para longa duração, usando token inicial:", err);
  }

  const expiresAt = expiresInSeconds
    ? new Date(Date.now() + expiresInSeconds * 1000).toISOString()
    : undefined;

  return { accessToken, expiresAt };
}

export async function fetchFacebookUserProfile(
  accessToken: string
): Promise<{ id: string; name: string }> {
  const url = `${META_GRAPH_BASE}/me?fields=id,name&access_token=${encodeURIComponent(accessToken)}`;
  const res = await fetch(url, { cache: "no-store" });
  const json = await res.json();

  if (!res.ok || json.error) {
    throw new Error(json?.error?.message || "Erro ao consultar perfil do Facebook.");
  }

  return {
    id: String(json.id || ""),
    name: String(json.name || "Usuário Facebook"),
  };
}
