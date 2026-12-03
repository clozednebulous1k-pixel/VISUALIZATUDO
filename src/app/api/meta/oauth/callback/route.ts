import { connection, NextRequest, NextResponse } from "next/server";
import {
  encryptOAuthCookiePayload,
  exchangeCodeForLongLivedToken,
  fetchFacebookUserProfile,
  getMetaOAuthConfig,
  META_OAUTH_PAYLOAD_COOKIE,
  META_OAUTH_SESSION_COOKIE,
  META_OAUTH_STATE_COOKIE,
  META_OAUTH_TOKEN_COOKIE,
  OAuthTokenCookieData,
} from "@/lib/metaOAuth";
import { fetchUserAdAccounts, formatAdAccountId } from "@/services/metaAdsService";
import { createPendingOAuthSession } from "@/services/connectedAccountsStore";

function redirectWithError(origin: string, code: string, detail?: string) {
  const url = new URL("/", origin);
  url.searchParams.set("meta_oauth_error", code);
  if (detail) {
    url.searchParams.set("meta_oauth_detail", detail.slice(0, 180));
  }
  const response = NextResponse.redirect(url);
  response.cookies.delete(META_OAUTH_STATE_COOKIE);
  return response;
}

export async function GET(request: NextRequest) {
  await connection();
  const config = getMetaOAuthConfig(request);
  try {
    const { searchParams } = new URL(request.url);

    const errorParam = searchParams.get("error");
    const errorReason = searchParams.get("error_description") || searchParams.get("error_reason");
    if (errorParam) {
      return redirectWithError(
        config.origin,
        errorParam === "access_denied" ? "cancelled" : "oauth_denied",
        errorReason || undefined
      );
    }

    if (!config.configured) {
      return redirectWithError(config.origin, "missing_config");
    }

    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const savedState = request.cookies.get(META_OAUTH_STATE_COOKIE)?.value;

    if (!code) {
      return redirectWithError(config.origin, "missing_code");
    }

    if (!state || !savedState || state !== savedState) {
      return redirectWithError(config.origin, "invalid_state");
    }

    const { accessToken, expiresAt } = await exchangeCodeForLongLivedToken({
      code,
      appId: config.appId,
      appSecret: config.appSecret,
      redirectUri: config.redirectUri,
    });

    const [fbUser, rawAccounts] = await Promise.all([
      fetchFacebookUserProfile(accessToken),
      fetchUserAdAccounts(accessToken),
    ]);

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

    const session = await createPendingOAuthSession({
      fbUserId: fbUser.id,
      fbUserName: fbUser.name,
      accessToken,
      tokenExpiresAt: expiresAt,
      accounts,
    });

    const successUrl = new URL("/", config.origin);
    successUrl.searchParams.set("meta_oauth", "select");

    const response = NextResponse.redirect(successUrl);
    response.cookies.delete(META_OAUTH_STATE_COOKIE);
    const cookieOpts = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: config.origin.startsWith("https://"),
      path: "/",
      maxAge: 60 * 15, // 15 minutos para escolher as contas
    };
    response.cookies.set(META_OAUTH_SESSION_COOKIE, session.sessionId, cookieOpts);

    const encryptedPayload = encryptOAuthCookiePayload(session);
    if (encryptedPayload) {
      response.cookies.set(META_OAUTH_PAYLOAD_COOKIE, encryptedPayload, cookieOpts);
    }

    // Cookie leve (~450 bytes) que SEMPRE cabe mesmo se o usuário tiver 100+ contas de anúncios
    const tokenCookieData: OAuthTokenCookieData = {
      fbUserId: session.fbUserId,
      fbUserName: session.fbUserName,
      accessToken: session.accessToken,
      tokenExpiresAt: session.tokenExpiresAt,
      expiresAt: session.expiresAt,
    };
    const encryptedToken = encryptOAuthCookiePayload(tokenCookieData);
    if (encryptedToken) {
      response.cookies.set(META_OAUTH_TOKEN_COOKIE, encryptedToken, cookieOpts);
    }

    return response;
  } catch (err: any) {
    console.error("Erro no callback Meta OAuth:", err);
    return redirectWithError(
      config.origin,
      "exchange_failed",
      err?.message || "Erro ao conectar conta do Facebook."
    );
  }
}
