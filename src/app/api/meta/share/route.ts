import { NextRequest, NextResponse } from "next/server";
import {
  createReportShareToken,
  getMetaOAuthConfig,
  readConnectedAccountsCookie,
} from "@/lib/metaOAuth";
import { formatAdAccountId } from "@/services/metaAdsService";
import {
  getConnectedAccountById,
  upsertConnectedAccount,
} from "@/services/connectedAccountsStore";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawAccountId = String(body?.adAccountId || "").trim();
    const accountName = String(body?.accountName || "").trim();

    if (!rawAccountId) {
      return NextResponse.json(
        { error: "ID da conta de anúncios é obrigatório." },
        { status: 400 }
      );
    }

    const normalizedId = formatAdAccountId(rawAccountId);

    // Se a conta estiver no cookie do usuário mas ainda não salva no Firestore, garante persistência
    const existingStored = await getConnectedAccountById(normalizedId);
    if (!existingStored?.accessToken) {
      const cookieMatch = readConnectedAccountsCookie(request).find(
        (a) => formatAdAccountId(a.adAccountId) === normalizedId
      );
      if (cookieMatch?.accessToken) {
        await upsertConnectedAccount({
          name: accountName || cookieMatch.name,
          adAccountId: normalizedId,
          active: cookieMatch.active,
          currency: cookieMatch.currency || "BRL",
          timezone: cookieMatch.timezone,
          businessName: cookieMatch.businessName,
          connectedVia: cookieMatch.connectedVia,
          connectedByName: cookieMatch.connectedByName,
          accessToken: cookieMatch.accessToken,
          tokenExpiresAt: cookieMatch.tokenExpiresAt,
        });
      }
    }

    const displayName = accountName || existingStored?.name || normalizedId;
    const token = createReportShareToken({
      adAccountId: normalizedId,
      accountName: displayName,
    });

    const { origin } = getMetaOAuthConfig(request);
    const shareUrl = `${origin}/relatorio/${token}`;

    return NextResponse.json({
      success: true,
      token,
      shareUrl,
      accountName: displayName,
      adAccountId: normalizedId,
    });
  } catch (err: any) {
    console.error("Erro ao gerar link de relatório:", err);
    return NextResponse.json(
      { error: err?.message || "Erro ao gerar link compartilhável." },
      { status: 500 }
    );
  }
}
