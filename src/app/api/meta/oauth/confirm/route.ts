import { NextRequest, NextResponse } from "next/server";
import {
  ConnectedCookieAccount,
  decryptOAuthCookiePayload,
  encryptOAuthCookiePayload,
  META_CONNECTED_COOKIE,
  META_OAUTH_PAYLOAD_COOKIE,
  META_OAUTH_SESSION_COOKIE,
  META_OAUTH_TOKEN_COOKIE,
  OAuthTokenCookieData,
  readConnectedAccountsCookie,
} from "@/lib/metaOAuth";
import {
  deletePendingOAuthSession,
  getPendingOAuthSession,
  PendingOAuthAdAccount,
  PendingOAuthSession,
  toPublicAccount,
  upsertConnectedAccount,
} from "@/services/connectedAccountsStore";
import { fetchUserAdAccounts, formatAdAccountId } from "@/services/metaAdsService";

export async function POST(request: NextRequest) {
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

  let tokenOnlySession: OAuthTokenCookieData | null = null;
  if (!session && tokenCookie) {
    const decodedToken = decryptOAuthCookiePayload<OAuthTokenCookieData>(tokenCookie);
    if (decodedToken && decodedToken.expiresAt > Date.now() && decodedToken.accessToken) {
      tokenOnlySession = decodedToken;
    }
  }

  if (!session && !tokenOnlySession) {
    const res = NextResponse.json(
      { error: "Sessão do Facebook expirada. Faça login novamente." },
      { status: 401 }
    );
    res.cookies.delete(META_OAUTH_SESSION_COOKIE);
    res.cookies.delete(META_OAUTH_PAYLOAD_COOKIE);
    res.cookies.delete(META_OAUTH_TOKEN_COOKIE);
    return res;
  }

  try {
    const body = await request.json();
    const selectedIds: string[] = Array.isArray(body?.selectedAccountIds)
      ? body.selectedAccountIds.map((id: string) => formatAdAccountId(String(id)))
      : [];

    if (selectedIds.length === 0) {
      return NextResponse.json(
        { error: "Selecione pelo menos uma conta de anúncios para conectar." },
        { status: 400 }
      );
    }

    const fbUserId = session?.fbUserId || tokenOnlySession!.fbUserId;
    const fbUserName = session?.fbUserName || tokenOnlySession!.fbUserName;
    const accessToken = session?.accessToken || tokenOnlySession!.accessToken;
    const tokenExpiresAt = session?.tokenExpiresAt || tokenOnlySession!.tokenExpiresAt;

    let availableAccounts: PendingOAuthAdAccount[] = session?.accounts || [];
    if (availableAccounts.length === 0) {
      const rawAccounts = await fetchUserAdAccounts(accessToken);
      availableAccounts = rawAccounts.map((acc: any) => {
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
    }

    const selectedSet = new Set(selectedIds);
    const chosenAccounts = availableAccounts.filter((acc) =>
      selectedSet.has(formatAdAccountId(acc.id))
    );

    if (chosenAccounts.length === 0) {
      return NextResponse.json(
        { error: "As contas selecionadas não pertencem à sessão autenticada." },
        { status: 400 }
      );
    }

    const saved = [];
    const savedWithTokens: ConnectedCookieAccount[] = [];

    for (const acc of chosenAccounts) {
      const record = await upsertConnectedAccount({
        name: acc.name,
        adAccountId: acc.id,
        active: acc.active,
        currency: acc.currency || "BRL",
        timezone: acc.timezone,
        businessName: acc.businessName,
        connectedVia: "oauth",
        connectedByName: fbUserName,
        connectedByFbId: fbUserId,
        accessToken,
        tokenExpiresAt,
      });
      saved.push(toPublicAccount(record));
      savedWithTokens.push({
        id: record.id,
        name: record.name,
        adAccountId: record.adAccountId,
        active: record.active,
        currency: record.currency,
        timezone: record.timezone,
        businessName: record.businessName,
        connectedVia: "oauth",
        connectedByName: record.connectedByName,
        accessToken: record.accessToken,
        tokenExpiresAt: record.tokenExpiresAt,
        createdAt: record.createdAt,
      });
    }

    if (sessionId) {
      await deletePendingOAuthSession(sessionId);
    }

    const response = NextResponse.json({
      success: true,
      connectedAccounts: saved,
    });
    response.cookies.delete(META_OAUTH_SESSION_COOKIE);
    response.cookies.delete(META_OAUTH_PAYLOAD_COOKIE);
    response.cookies.delete(META_OAUTH_TOKEN_COOKIE);

    // Fallback seguro via cookie HttpOnly criptografado (caso Firestore ainda não esteja ativo)
    const existingCookieAccounts = readConnectedAccountsCookie(request);
    const cookieMap = new Map<string, ConnectedCookieAccount>();
    for (const item of existingCookieAccounts) {
      cookieMap.set(formatAdAccountId(item.adAccountId), item);
    }
    for (const item of savedWithTokens) {
      cookieMap.set(formatAdAccountId(item.adAccountId), item);
    }
    const mergedCookieAccounts = Array.from(cookieMap.values()).slice(0, 4);
    const packedConnected = encryptOAuthCookiePayload(mergedCookieAccounts);
    if (packedConnected) {
      const isHttps = request.url.startsWith("https://");
      response.cookies.set(META_CONNECTED_COOKIE, packedConnected, {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
        path: "/",
        maxAge: 60 * 60 * 24 * 60, // 60 dias
      });
    }

    return response;
  } catch (err: any) {
    console.error("Erro ao confirmar contas Meta OAuth:", err);
    return NextResponse.json(
      { error: err?.message || "Erro ao salvar contas conectadas." },
      { status: 500 }
    );
  }
}
