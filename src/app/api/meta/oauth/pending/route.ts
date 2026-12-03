import { connection, NextRequest, NextResponse } from "next/server";
import {
  decryptOAuthCookiePayload,
  META_OAUTH_PAYLOAD_COOKIE,
  META_OAUTH_SESSION_COOKIE,
  META_OAUTH_TOKEN_COOKIE,
  OAuthTokenCookieData,
} from "@/lib/metaOAuth";
import {
  deletePendingOAuthSession,
  getPendingOAuthSession,
  PendingOAuthSession,
} from "@/services/connectedAccountsStore";
import { fetchUserAdAccounts, formatAdAccountId } from "@/services/metaAdsService";

export async function GET(request: NextRequest) {
  await connection();
  const sessionId = request.cookies.get(META_OAUTH_SESSION_COOKIE)?.value;
  const fallbackPayload = request.cookies.get(META_OAUTH_PAYLOAD_COOKIE)?.value;
  const tokenCookie = request.cookies.get(META_OAUTH_TOKEN_COOKIE)?.value;

  let session: PendingOAuthSession | null = sessionId
    ? await getPendingOAuthSession(sessionId)
    : null;

  if (!session && fallbackPayload) {
    const decoded = decryptOAuthCookiePayload<PendingOAuthSession>(fallbackPayload);
    if (decoded && decoded.expiresAt > Date.now()) {
      session = decoded;
    }
  }

  // Fallback para perfis com 100+ contas onde o payload completo não cabe no cookie
  if (!session && tokenCookie) {
    const tokenData = decryptOAuthCookiePayload<OAuthTokenCookieData>(tokenCookie);
    if (tokenData && tokenData.expiresAt > Date.now() && tokenData.accessToken) {
      try {
        const rawAccounts = await fetchUserAdAccounts(tokenData.accessToken);
        const accounts = rawAccounts.map((acc: any) => {
          const formattedId = formatAdAccountId(String(acc.id || acc.account_id || ""));
          return {
            id: formattedId,
            accountId: String(acc.account_id || formattedId.replace(/^act_/, "")),
            name: String(acc.name || `Conta ${acc.account_id || formattedId}`),
            active: acc.account_status === 1,
            currency: acc.currency || "BRL",
            timezone: acc.timezone_name || undefined,
            businessName: acc.business_name || undefined,
          };
        });
        session = {
          sessionId: sessionId || "cookie-session",
          fbUserId: tokenData.fbUserId,
          fbUserName: tokenData.fbUserName,
          accessToken: tokenData.accessToken,
          tokenExpiresAt: tokenData.tokenExpiresAt,
          accounts,
          createdAt: Date.now(),
          expiresAt: tokenData.expiresAt,
        };
      } catch (err) {
        console.error("Erro ao recarregar contas do Facebook pelo cookie token:", err);
      }
    }
  }

  if (!session) {
    const res = NextResponse.json(
      { error: "Sessão do Facebook expirada. Clique novamente em Conectar com Facebook." },
      { status: 404 }
    );
    res.cookies.delete(META_OAUTH_SESSION_COOKIE);
    res.cookies.delete(META_OAUTH_PAYLOAD_COOKIE);
    res.cookies.delete(META_OAUTH_TOKEN_COOKIE);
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
  res.cookies.delete(META_OAUTH_TOKEN_COOKIE);
  return res;
}
