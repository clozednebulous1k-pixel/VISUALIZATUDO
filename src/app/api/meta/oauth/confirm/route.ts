import { NextRequest, NextResponse } from "next/server";
import {
  decryptOAuthCookiePayload,
  META_OAUTH_PAYLOAD_COOKIE,
  META_OAUTH_SESSION_COOKIE,
} from "@/lib/metaOAuth";
import {
  deletePendingOAuthSession,
  getPendingOAuthSession,
  PendingOAuthSession,
  toPublicAccount,
  upsertConnectedAccount,
} from "@/services/connectedAccountsStore";
import { formatAdAccountId } from "@/services/metaAdsService";

export async function POST(request: NextRequest) {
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
      { error: "Sessão do Facebook expirada. Faça login novamente." },
      { status: 401 }
    );
    res.cookies.delete(META_OAUTH_SESSION_COOKIE);
    res.cookies.delete(META_OAUTH_PAYLOAD_COOKIE);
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

    const selectedSet = new Set(selectedIds);
    const chosenAccounts = session.accounts.filter((acc) =>
      selectedSet.has(formatAdAccountId(acc.id))
    );

    if (chosenAccounts.length === 0) {
      return NextResponse.json(
        { error: "As contas selecionadas não pertencem à sessão autenticada." },
        { status: 400 }
      );
    }

    const saved = [];
    for (const acc of chosenAccounts) {
      const record = await upsertConnectedAccount({
        name: acc.name,
        adAccountId: acc.id,
        active: acc.active,
        currency: acc.currency || "BRL",
        timezone: acc.timezone,
        businessName: acc.businessName,
        connectedVia: "oauth",
        connectedByName: session.fbUserName,
        connectedByFbId: session.fbUserId,
        accessToken: session.accessToken,
        tokenExpiresAt: session.tokenExpiresAt,
      });
      saved.push(toPublicAccount(record));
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
    return response;
  } catch (err: any) {
    console.error("Erro ao confirmar contas Meta OAuth:", err);
    return NextResponse.json(
      { error: err?.message || "Erro ao salvar contas conectadas." },
      { status: 500 }
    );
  }
}
