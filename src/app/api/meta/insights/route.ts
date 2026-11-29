import { NextResponse } from "next/server";
import { fetchAccountInsights, fetchDailyInsights, fetchCampaignsList } from "@/services/metaAdsService";

// Dados simulados realistas para exibição imediata caso ainda não haja token configurado
function getMockData() {
  const dates = [
    "2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", 
    "2026-11-27", "2026-11-28", "2026-11-29"
  ];
  
  const daily = dates.map((date, idx) => {
    const spend = 350 + idx * 45 + (idx % 2 === 0 ? 30 : -20);
    const revenue = spend * (3.4 + (idx % 3) * 0.4);
    const purchases = Math.floor(revenue / 140);
    const clicks = Math.floor(spend / 1.1);
    return {
      date,
      spend: Number(spend.toFixed(2)),
      revenue: Number(revenue.toFixed(2)),
      roas: Number((revenue / spend).toFixed(2)),
      purchases,
      leads: Math.floor(purchases * 2.2),
      clicks,
      impressions: clicks * 42,
      cpc: 1.1,
      cpm: 26.2,
      ctr: 2.38,
    };
  });

  const totalSpend = daily.reduce((acc, curr) => acc + curr.spend, 0);
  const totalRevenue = daily.reduce((acc, curr) => acc + curr.revenue, 0);
  const totalPurchases = daily.reduce((acc, curr) => acc + curr.purchases, 0);
  const totalLeads = daily.reduce((acc, curr) => acc + curr.leads, 0);
  const totalClicks = daily.reduce((acc, curr) => acc + curr.clicks, 0);
  const totalImpressions = daily.reduce((acc, curr) => acc + curr.impressions, 0);

  const summary = {
    spend: Number(totalSpend.toFixed(2)),
    revenue: Number(totalRevenue.toFixed(2)),
    roas: Number((totalRevenue / totalSpend).toFixed(2)),
    purchases: totalPurchases,
    leads: totalLeads,
    clicks: totalClicks,
    impressions: totalImpressions,
    cpc: Number((totalSpend / totalClicks).toFixed(2)),
    cpm: Number(((totalSpend / totalImpressions) * 1000).toFixed(2)),
    ctr: Number(((totalClicks / totalImpressions) * 100).toFixed(2)),
  };

  const campaigns = [
    {
      id: "camp_001",
      name: "🔥 [CONVERSÃO] Black Friday / Escala Topo de Funil",
      status: "ACTIVE",
      objective: "OUTCOME_SALES",
      spend: Number((totalSpend * 0.55).toFixed(2)),
      revenue: Number((totalRevenue * 0.58).toFixed(2)),
      roas: 3.82,
      purchases: Math.floor(totalPurchases * 0.6),
      leads: 0,
      clicks: Math.floor(totalClicks * 0.55),
      impressions: Math.floor(totalImpressions * 0.55),
      cpc: 1.05,
      cpm: 24.5,
      ctr: 2.45,
    },
    {
      id: "camp_002",
      name: "🎯 [REMARKETING] Carrinho Abandonado & Visualizou Produto",
      status: "ACTIVE",
      objective: "OUTCOME_SALES",
      spend: Number((totalSpend * 0.25).toFixed(2)),
      revenue: Number((totalRevenue * 0.32).toFixed(2)),
      roas: 4.65,
      purchases: Math.floor(totalPurchases * 0.32),
      leads: 0,
      clicks: Math.floor(totalClicks * 0.25),
      impressions: Math.floor(totalImpressions * 0.2),
      cpc: 1.35,
      cpm: 32.8,
      ctr: 3.1,
    },
    {
      id: "camp_003",
      name: "💬 [LEADS / WHATSAPP] Atendimento Comercial",
      status: "ACTIVE",
      objective: "OUTCOME_LEADS",
      spend: Number((totalSpend * 0.20).toFixed(2)),
      revenue: Number((totalRevenue * 0.10).toFixed(2)),
      roas: 1.82,
      purchases: Math.floor(totalPurchases * 0.08),
      leads: totalLeads,
      clicks: Math.floor(totalClicks * 0.2),
      impressions: Math.floor(totalImpressions * 0.25),
      cpc: 0.95,
      cpm: 20.1,
      ctr: 2.12,
    },
  ];

  return { isMock: true, summary, daily, campaigns };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const adAccountId = searchParams.get("adAccountId");
  const since = searchParams.get("since") || "2026-11-23";
  const until = searchParams.get("until") || "2026-11-29";
  const token = process.env.META_ACCESS_TOKEN;

  // Se não houver token configurado nas variáveis de ambiente, devolve dados simulados fiéis
  if (!token || !adAccountId || adAccountId === "act_demo") {
    return NextResponse.json(getMockData());
  }

  try {
    const [summary, daily, campaigns] = await Promise.all([
      fetchAccountInsights(adAccountId, token, { since, until }),
      fetchDailyInsights(adAccountId, token, { since, until }),
      fetchCampaignsList(adAccountId, token, { since, until }),
    ]);

    return NextResponse.json({
      isMock: false,
      summary,
      daily,
      campaigns,
    });
  } catch (error: any) {
    console.error("Erro ao consultar Meta API:", error);
    // Em caso de erro na chave ou conta, retorna fallback com flag de erro
    return NextResponse.json({
      error: error.message,
      ...getMockData(),
    });
  }
}
