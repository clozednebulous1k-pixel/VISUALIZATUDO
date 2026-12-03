import { connection, NextResponse } from "next/server";
import { formatAdAccountId } from "@/services/metaAdsService";
import { resolveTokenForAccount } from "@/services/connectedAccountsStore";
import { readConnectedAccountsCookie } from "@/lib/metaOAuth";

const META_API_VERSION = process.env.META_API_VERSION || "v21.0";
const META_BASE_URL = `https://graph.facebook.com/${META_API_VERSION}`;

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const adAccountId = searchParams.get("adAccountId") || "act_1778751136912169";
  const normalizedId = formatAdAccountId(adAccountId);
  const cookieMatch = readConnectedAccountsCookie(request).find(
    (a) => formatAdAccountId(a.adAccountId) === normalizedId
  );
  const token = cookieMatch?.accessToken || (await resolveTokenForAccount(adAccountId));

  if (!token) {
    return NextResponse.json({ error: "Token não configurado para esta conta." });
  }

  try {
    const formattedId = formatAdAccountId(adAccountId);
    const encodedToken = encodeURIComponent(token);

    // 1. Insights gerais da conta (Total histórico)
    const insUrl = `${META_BASE_URL}/${formattedId}/insights?date_preset=maximum&fields=spend,impressions,clicks,cpc,cpm,ctr,actions,action_values&access_token=${encodedToken}`;
    // 2. Insights diários dos últimos 30 dias para o gráfico
    const dailyUrl = `${META_BASE_URL}/${formattedId}/insights?date_preset=last_30d&time_increment=1&fields=spend,impressions,clicks,actions,action_values&access_token=${encodedToken}`;
    // 3. Campanhas ativas
    const campUrl = `${META_BASE_URL}/${formattedId}/campaigns?fields=id,name,status,objective,insights.date_preset(maximum){spend,clicks,impressions,cpc,cpm,ctr,actions,action_values}&limit=50&access_token=${encodedToken}`;

    const [insRes, dailyRes, campRes] = await Promise.all([
      fetch(insUrl, { cache: "no-store" }),
      fetch(dailyUrl, { cache: "no-store" }),
      fetch(campUrl, { cache: "no-store" }),
    ]);

    const [insJson, dailyJson, campJson] = await Promise.all([
      insRes.json(),
      dailyRes.json(),
      campRes.json(),
    ]);

    const apiError = insJson?.error || dailyJson?.error || campJson?.error;
    if (apiError) {
      return NextResponse.json({
        isMock: false,
        error: `Meta API: ${apiError.message}`,
        summary: {
          spend: 0,
          revenue: 0,
          roas: 0,
          purchases: 0,
          leads: 0,
          clicks: 0,
          impressions: 0,
          cpc: 0,
          cpm: 0,
          ctr: 0,
        },
        daily: [],
        campaigns: [],
      });
    }

    const insData = insJson.data?.[0] || {};
    const actions = insData.actions || [];
    const actionValues = insData.action_values || [];

    const purchaseMatch = actions.find((a: any) => a.action_type.includes("purchase"));
    const valueMatch = actionValues.find((a: any) => a.action_type.includes("purchase"));
    const leadMatch = actions.find((a: any) => a.action_type.includes("lead"));

    const spend = Number(insData.spend || 0);
    const revenue = valueMatch ? Number(valueMatch.value) : 0;
    const roas = spend > 0 ? Number((revenue / spend).toFixed(2)) : 0;
    const clicks = Number(insData.clicks || 0);
    const impressions = Number(insData.impressions || 0);

    const summary = {
      spend,
      revenue,
      roas,
      purchases: purchaseMatch ? Number(purchaseMatch.value) : 0,
      leads: leadMatch ? Number(leadMatch.value) : 0,
      clicks,
      impressions,
      cpc: Number(insData.cpc || 0),
      cpm: Number(insData.cpm || 0),
      ctr: Number(insData.ctr || 0),
    };

    // Formata os dados diários reais da Meta
    const daily = (dailyJson.data || []).map((item: any) => {
      const dActions = item.actions || [];
      const dActionValues = item.action_values || [];
      const dValueMatch = dActionValues.find((a: any) => a.action_type.includes("purchase"));
      const dLeadMatch = dActions.find((a: any) => a.action_type.includes("lead"));
      const dSpend = Number(item.spend || 0);
      const dRev = dValueMatch ? Number(dValueMatch.value) : 0;

      return {
        date: item.date_start,
        spend: dSpend,
        revenue: dRev,
        roas: dSpend > 0 ? Number((dRev / dSpend).toFixed(2)) : 0,
        purchases: 0,
        leads: dLeadMatch ? Number(dLeadMatch.value) : 0,
        clicks: Number(item.clicks || 0),
        impressions: Number(item.impressions || 0),
        cpc: 0,
        cpm: 0,
        ctr: 0,
      };
    });

    // Formata as campanhas reais da Meta
    const campaigns = (campJson.data || []).map((camp: any) => {
      const cIns = camp.insights?.data?.[0] || {};
      const cActions = cIns.actions || [];
      const cActionValues = cIns.action_values || [];
      const cPurchaseMatch = cActions.find((a: any) => a.action_type.includes("purchase"));
      const cValueMatch = cActionValues.find((a: any) => a.action_type.includes("purchase"));
      const cLeadMatch = cActions.find((a: any) => a.action_type.includes("lead"));

      const cSpend = Number(cIns.spend || 0);
      const cRev = cValueMatch ? Number(cValueMatch.value) : 0;

      return {
        id: camp.id,
        name: camp.name,
        status: camp.status,
        objective: camp.objective,
        spend: cSpend,
        revenue: cRev,
        roas: cSpend > 0 ? Number((cRev / cSpend).toFixed(2)) : 0,
        purchases: cPurchaseMatch ? Number(cPurchaseMatch.value) : 0,
        leads: cLeadMatch ? Number(cLeadMatch.value) : 0,
        clicks: Number(cIns.clicks || 0),
        impressions: Number(cIns.impressions || 0),
        cpc: Number(cIns.cpc || 0),
        cpm: Number(cIns.cpm || 0),
        ctr: Number(cIns.ctr || 0),
      };
    });

    return NextResponse.json({
      isMock: false,
      summary,
      daily,
      campaigns,
    });
  } catch (error: any) {
    console.error("Erro ao puxar dados reais:", error);
    return NextResponse.json({ error: error.message });
  }
}
