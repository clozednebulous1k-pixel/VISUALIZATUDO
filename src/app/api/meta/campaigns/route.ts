import { NextResponse } from "next/server";
import { CampaignInsight } from "@/types";

// Simulação persistida em memória durante execução para CRUD completo
// Quando conectado à Meta API oficial, delega para a Graph API
let storedCampaigns: Record<string, CampaignInsight[]> = {
  act_1029384756: [
    {
      id: "camp_001",
      name: "🔥 [CONVERSÃO] Black Friday / Escala Topo de Funil",
      status: "ACTIVE",
      objective: "OUTCOME_SALES",
      spend: 1850.4,
      revenue: 7240.0,
      roas: 3.91,
      purchases: 52,
      leads: 0,
      clicks: 1680,
      impressions: 74200,
      cpc: 1.1,
      cpm: 24.9,
      ctr: 2.26,
    },
    {
      id: "camp_002",
      name: "🎯 [REMARKETING] Carrinho Abandonado & Visualizou Produto",
      status: "ACTIVE",
      objective: "OUTCOME_SALES",
      spend: 840.2,
      revenue: 3950.5,
      roas: 4.7,
      purchases: 28,
      leads: 0,
      clicks: 620,
      impressions: 19800,
      cpc: 1.35,
      cpm: 42.4,
      ctr: 3.13,
    },
    {
      id: "camp_003",
      name: "💬 [LEADS / WHATSAPP] Atendimento Comercial",
      status: "PAUSED",
      objective: "OUTCOME_LEADS",
      spend: 670.0,
      revenue: 1240.0,
      roas: 1.85,
      purchases: 9,
      leads: 114,
      clicks: 710,
      impressions: 33500,
      cpc: 0.94,
      cpm: 20.0,
      ctr: 2.12,
    },
  ],
  act_5647382910: [
    {
      id: "camp_004",
      name: "💄 [LANÇAMENTO] Batom Matte Coleção Verão",
      status: "ACTIVE",
      objective: "OUTCOME_SALES",
      spend: 1420.0,
      revenue: 6150.0,
      roas: 4.33,
      purchases: 68,
      leads: 0,
      clicks: 1450,
      impressions: 58000,
      cpc: 0.98,
      cpm: 24.4,
      ctr: 2.5,
    },
  ],
  act_9988776655: [
    {
      id: "camp_005",
      name: "📈 [LEADS QUALIFICADOS] Consultoria Financeira B2B",
      status: "ACTIVE",
      objective: "OUTCOME_LEADS",
      spend: 2100.0,
      revenue: 8900.0,
      roas: 4.24,
      purchases: 14,
      leads: 180,
      clicks: 1950,
      impressions: 82000,
      cpc: 1.08,
      cpm: 25.6,
      ctr: 2.38,
    },
  ],
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const adAccountId = searchParams.get("adAccountId") || "act_1029384756";
  const list = storedCampaigns[adAccountId] || [];
  return NextResponse.json(list);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { adAccountId, name, objective, spend, revenue, purchases, leads, status } = body;

    const accountId = adAccountId || "act_1029384756";
    if (!storedCampaigns[accountId]) {
      storedCampaigns[accountId] = [];
    }

    const calculatedSpend = Number(spend) || 0;
    const calculatedRevenue = Number(revenue) || 0;
    const calculatedRoas = calculatedSpend > 0 ? Number((calculatedRevenue / calculatedSpend).toFixed(2)) : 0;
    const clicks = Math.floor(calculatedSpend > 0 ? calculatedSpend / 1.15 : 100);
    const impressions = clicks * 38;

    const newCampaign: CampaignInsight = {
      id: `camp_${Date.now()}`,
      name: name || "Nova Campanha",
      status: status || "ACTIVE",
      objective: objective || "OUTCOME_SALES",
      spend: calculatedSpend,
      revenue: calculatedRevenue,
      roas: calculatedRoas,
      purchases: Number(purchases) || 0,
      leads: Number(leads) || 0,
      clicks,
      impressions,
      cpc: Number((calculatedSpend / (clicks || 1)).toFixed(2)),
      cpm: Number(((calculatedSpend / (impressions || 1)) * 1000).toFixed(2)),
      ctr: 2.45,
    };

    storedCampaigns[accountId].unshift(newCampaign);

    return NextResponse.json({ success: true, campaign: newCampaign });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const adAccountId = searchParams.get("adAccountId") || "act_1029384756";

    if (!id) {
      return NextResponse.json({ error: "ID da campanha não informado" }, { status: 400 });
    }

    if (storedCampaigns[adAccountId]) {
      storedCampaigns[adAccountId] = storedCampaigns[adAccountId].filter((c) => c.id !== id);
    }

    return NextResponse.json({ success: true, deletedId: id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, adAccountId, status } = body;

    const accountId = adAccountId || "act_1029384756";
    if (storedCampaigns[accountId]) {
      const camp = storedCampaigns[accountId].find((c) => c.id === id);
      if (camp) {
        camp.status = status;
        return NextResponse.json({ success: true, campaign: camp });
      }
    }

    return NextResponse.json({ error: "Campanha não encontrada" }, { status: 404 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
