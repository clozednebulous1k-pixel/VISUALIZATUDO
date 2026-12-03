import { connection, NextRequest, NextResponse } from "next/server";
import {
  decryptOAuthCookiePayload,
  META_OAUTH_PAYLOAD_COOKIE,
  META_OAUTH_SESSION_COOKIE,
} from "@/lib/metaOAuth";
import {
  deletePendingOAuthSession,
  getPendingOAuthSession,
  PendingOAuthSession,
} from "@/services/connectedAccountsStore";

export async function GET(request: NextRequest) {
  await connection();
  const sessionId = request.cookies.get(META_OAUTH_SESSION_COOKIE)?.value;
  const fallbackPayload = request.cookies.get(META_OAUTH_PAYLOAD_COOKIE)?.value;

  let session: PendingOAuthSession | null = sessionId
    ? await getPendingOAuthSession(sessionId)
    : null;

  if (!session && fallbackPayload) {
    const decoded = decryptOAuthCookiePayload<PendingOAuthSession>(fallbackPayload);
    if (decoded && decoded.expiresAt > Date.now()) {
      session = decoded;
    }
  }

  if (!session) {
    const res = NextResponse.json(
      { error: "Sessão do Facebook expirada. Clique novamente em Conectar com Facebook." },
      { status: 404 }
    );
    res.cookies.delete(META_OAUTH_SESSION_COOKIE);
    res.cookies.delete(META_OAUTH_PAYLOAD_COOKIE);
    return res;
  }

  // Nunca retorna o accessToken para o navegador
  return NextResponse.json({
    fbUser: {
      id: session.fbUserId,
      name: session.fbUserName,
    },
    tokenExpiresAt: session.tokenExpiresAt,
    accounts: session.accounts,
  });
}

export async function DELETE(request: NextRequest) {
  const sessionId = request.cookies.get(META_OAUTH_SESSION_COOKIE)?.value;
  if (sessionId) {
    await deletePendingOAuthSession(sessionId);
  }
  const res = NextResponse.json({ success: true });
  res.cookies.delete(META_OAUTH_SESSION_COOKIE);
  res.cookies.delete(META_OAUTH_PAYLOAD_COOKIE);
  return res;
}
