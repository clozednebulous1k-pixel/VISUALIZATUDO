import { NextResponse } from "next/server";
import { formatAdAccountId } from "@/services/metaAdsService";

const META_API_VERSION = process.env.META_API_VERSION || "v21.0";
const META_BASE_URL = `https://graph.facebook.com/${META_API_VERSION}`;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const adAccountId = searchParams.get("adAccountId") || "act_1778751136912169";
  const token = process.env.META_ACCESS_TOKEN;

  if (!token) {
    return NextResponse.json({ campaigns: [] });
  }

  try {
    const formattedId = formatAdAccountId(adAccountId);
    const url = `${META_BASE_URL}/${formattedId}/campaigns?fields=id,name,status,objective,effective_status,insights.date_preset(maximum){spend,clicks,impressions,cpc,cpm,ctr,actions,action_values}&limit=50&access_token=${token}`;

    const res = await fetch(url);
    const json = await res.json();

    if (json.error) {
      console.error("Meta API Campaign Error:", json.error);
      return NextResponse.json({ error: json.error.message, campaigns: [] });
    }

    const campaigns = (json.data || []).map((camp: any) => {
      const ins = camp.insights?.data?.[0] || {};
      const actions = ins.actions || [];
      const actionValues = ins.action_values || [];

      // Extrai faturamento e compras
      const purchaseMatch = actions.find((a: any) => a.action_type.includes("purchase"));
      const valueMatch = actionValues.find((a: any) => a.action_type.includes("purchase"));
      const leadMatch = actions.find((a: any) => a.action_type.includes("lead"));

      const spend = Number(ins.spend || 0);
      const revenue = valueMatch ? Number(valueMatch.value) : 0;
      const roas = spend > 0 ? Number((revenue / spend).toFixed(2)) : 0;

      return {
        id: camp.id,
        name: camp.name,
        status: camp.status,
        objective: camp.objective,
        spend,
        revenue,
        roas,
        purchases: purchaseMatch ? Number(purchaseMatch.value) : 0,
        leads: leadMatch ? Number(leadMatch.value) : 0,
        clicks: Number(ins.clicks || 0),
        impressions: Number(ins.impressions || 0),
        cpc: Number(ins.cpc || 0),
        cpm: Number(ins.cpm || 0),
        ctr: Number(ins.ctr || 0),
      };
    });

    return NextResponse.json(campaigns);
  } catch (error: any) {
    console.error("Erro ao consultar campanhas:", error);
    return NextResponse.json({ error: error.message, campaigns: [] });
  }
}
