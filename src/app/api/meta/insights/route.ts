import { connection, NextResponse } from "next/server";
import { formatAdAccountId, parseMessages } from "@/services/metaAdsService";
import { resolveTokenForAccount } from "@/services/connectedAccountsStore";
import { readConnectedAccountsCookie } from "@/lib/metaOAuth";

const META_API_VERSION = process.env.META_API_VERSION || "v21.0";
const META_BASE_URL = `https://graph.facebook.com/${META_API_VERSION}`;
const INSIGHTS_CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutos de cache para proteger cotas e limites
const MAX_CAMPAIGNS_LIMIT = 100;
const ALLOWED_PRESETS = new Set(["today", "last_7d", "last_30d", "maximum"]);

const globalInsightsCache = globalThis as unknown as {
  __metaInsightsCache?: Map<string, { payload: any; expiresAt: number }>;
};

function getInsightsCache() {
  if (!globalInsightsCache.__metaInsightsCache) {
    globalInsightsCache.__metaInsightsCache = new Map();
  }
  return globalInsightsCache.__metaInsightsCache;
}

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const adAccountId = searchParams.get("adAccountId") || "act_1778751136912169";
  const rawPreset = searchParams.get("datePreset") || "maximum";
  const datePreset = ALLOWED_PRESETS.has(rawPreset) ? rawPreset : "maximum";
  const forceRefresh = searchParams.get("refresh") === "1";

  const normalizedId = formatAdAccountId(adAccountId);
  const cacheKey = `${normalizedId}:${datePreset}`;
  const cache = getInsightsCache();

  if (!forceRefresh) {
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json({ ...cached.payload, fromCache: true });
    }
  }

  const cookieMatch = readConnectedAccountsCookie(request).find(
    (a) => formatAdAccountId(a.adAccountId) === normalizedId
  );
  const token = cookieMatch?.accessToken || (await resolveTokenForAccount(adAccountId));

  if (!token) {
    return NextResponse.json({ error: "Token não configurado para esta conta." });
  }

  try {
    const formattedId = normalizedId;
    const encodedToken = encodeURIComponent(token);
    const dailyPreset = datePreset === "today" ? "last_7d" : datePreset === "maximum" ? "last_30d" : datePreset;

    // 1. Insights gerais da conta no período selecionado (inclui impressões, alcance e mensagens)
    const insUrl = `${META_BASE_URL}/${formattedId}/insights?date_preset=${datePreset}&fields=spend,impressions,reach,clicks,cpc,cpm,ctr,actions,action_values&access_token=${encodedToken}`;
    // 2. Insights diários para o gráfico temporal (limitado a 30 dias)
    const dailyUrl = `${META_BASE_URL}/${formattedId}/insights?date_preset=${dailyPreset}&time_increment=1&fields=spend,impressions,reach,clicks,actions,action_values&limit=31&access_token=${encodedToken}`;
    // 3. Campanhas da conta com limite seguro de 100 campanhas
    const campUrl = `${META_BASE_URL}/${formattedId}/campaigns?fields=id,name,status,objective,insights.date_preset(${datePreset}){spend,clicks,impressions,reach,cpc,cpm,ctr,actions,action_values}&limit=${MAX_CAMPAIGNS_LIMIT}&access_token=${encodedToken}`;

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
          messages: 0,
          costPerMessage: 0,
          reach: 0,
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
    const reach = Number(insData.reach || 0);
    const messages = parseMessages(actions);
    const costPerMessage = messages > 0 ? Number((spend / messages).toFixed(2)) : 0;

    const summary = {
      spend,
      revenue,
      roas,
      purchases: purchaseMatch ? Number(purchaseMatch.value) : 0,
      leads: leadMatch ? Number(leadMatch.value) : 0,
      messages,
      costPerMessage,
      reach,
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
      const dPurchaseMatch = dActions.find((a: any) => a.action_type.includes("purchase"));
      const dSpend = Number(item.spend || 0);
      const dRev = dValueMatch ? Number(dValueMatch.value) : 0;
      const dMessages = parseMessages(dActions);

      return {
        date: item.date_start,
        spend: dSpend,
        revenue: dRev,
        roas: dSpend > 0 ? Number((dRev / dSpend).toFixed(2)) : 0,
        purchases: dPurchaseMatch ? Number(dPurchaseMatch.value) : 0,
        leads: dLeadMatch ? Number(dLeadMatch.value) : 0,
        messages: dMessages,
        costPerMessage: dMessages > 0 ? Number((dSpend / dMessages).toFixed(2)) : 0,
        reach: Number(item.reach || 0),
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
      const cMessages = parseMessages(cActions);
      const cPurchases = cPurchaseMatch ? Number(cPurchaseMatch.value) : 0;

      return {
        id: camp.id,
        name: camp.name,
        status: camp.status,
        objective: camp.objective,
        spend: cSpend,
        revenue: cRev,
        roas: cSpend > 0 ? Number((cRev / cSpend).toFixed(2)) : 0,
        purchases: cPurchases,
        leads: cLeadMatch ? Number(cLeadMatch.value) : 0,
        messages: cMessages,
        costPerMessage: cMessages > 0 ? Number((cSpend / cMessages).toFixed(2)) : 0,
        reach: Number(cIns.reach || 0),
        clicks: Number(cIns.clicks || 0),
        impressions: Number(cIns.impressions || 0),
        cpc: Number(cIns.cpc || 0),
        cpm: Number(cIns.cpm || 0),
        ctr: Number(cIns.ctr || 0),
        hasSales: cPurchases > 0 || cRev > 0,
      };
    });

    const payload = {
      isMock: false,
      datePreset,
      limitApplied: MAX_CAMPAIGNS_LIMIT,
      summary,
      daily,
      campaigns,
    };

    // Limita tamanho do cache em memória a 40 entradas
    if (cache.size >= 40) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(cacheKey, { payload, expiresAt: Date.now() + INSIGHTS_CACHE_TTL_MS });

    return NextResponse.json(payload);
  } catch (error: any) {
    console.error("Erro ao puxar dados reais:", error);
    return NextResponse.json({ error: error.message });
  }
}
