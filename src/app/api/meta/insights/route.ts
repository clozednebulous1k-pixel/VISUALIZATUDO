import { connection, NextResponse } from "next/server";
import { formatAdAccountId } from "@/services/metaAdsService";
import { resolveTokenForAccount } from "@/services/connectedAccountsStore";
import { readConnectedAccountsCookie } from "@/lib/metaOAuth";
import { fetchMetaDashboardData } from "@/services/metaDashboardData";

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const adAccountId = searchParams.get("adAccountId") || "act_1778751136912169";
  const datePreset = searchParams.get("datePreset") || "maximum";
  const forceRefresh = searchParams.get("refresh") === "1";

  const normalizedId = formatAdAccountId(adAccountId);
  const cookieMatch = readConnectedAccountsCookie(request).find(
    (a) => formatAdAccountId(a.adAccountId) === normalizedId
  );
  const token = cookieMatch?.accessToken || (await resolveTokenForAccount(adAccountId));

  if (!token) {
    return NextResponse.json({ error: "Token não configurado para esta conta." });
  }

  try {
    const payload = await fetchMetaDashboardData({
      adAccountId: normalizedId,
      token,
      datePreset,
      forceRefresh,
    });
    return NextResponse.json(payload);
  } catch (error: any) {
    console.error("Erro ao puxar dados reais:", error);
    return NextResponse.json({ error: error.message });
  }
}
