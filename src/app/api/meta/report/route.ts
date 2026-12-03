import { connection, NextRequest, NextResponse } from "next/server";
import { verifyReportShareToken } from "@/lib/metaOAuth";
import {
  getConnectedAccountById,
  resolveTokenForAccount,
} from "@/services/connectedAccountsStore";
import { fetchMetaDashboardData } from "@/services/metaDashboardData";

export async function GET(request: NextRequest) {
  await connection();
  const { searchParams } = new URL(request.url);
  const shareToken = searchParams.get("token");
  const datePreset = searchParams.get("datePreset") || "last_30d";
  const forceRefresh = searchParams.get("refresh") === "1";

  const verified = verifyReportShareToken(shareToken);
  if (!verified) {
    return NextResponse.json(
      { error: "Link de relatório inválido ou expirado." },
      { status: 403 }
    );
  }

  const storedAccount = await getConnectedAccountById(verified.adAccountId);
  const accessToken = await resolveTokenForAccount(verified.adAccountId);

  if (!accessToken) {
    return NextResponse.json(
      {
        error:
          "Esta conta de anúncios não está mais conectada. Peça ao gestor para reconectar via Facebook.",
      },
      { status: 404 }
    );
  }

  try {
    const data = await fetchMetaDashboardData({
      adAccountId: verified.adAccountId,
      token: accessToken,
      datePreset,
      forceRefresh,
    });

    return NextResponse.json({
      accountName: storedAccount?.name || verified.accountName,
      adAccountId: verified.adAccountId,
      connectedByName: storedAccount?.connectedByName,
      ...data,
    });
  } catch (err: any) {
    console.error("Erro ao gerar relatório compartilhado:", err);
    return NextResponse.json(
      { error: err?.message || "Erro ao carregar relatório." },
      { status: 500 }
    );
  }
}
