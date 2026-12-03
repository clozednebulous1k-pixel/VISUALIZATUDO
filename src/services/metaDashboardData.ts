import {
  formatAdAccountId,
  parseExtendedActions,
  parseMessages,
} from "@/services/metaAdsService";
import type { CampaignInsight, DailyInsight, MetricSummary } from "@/types";

const META_API_VERSION = process.env.META_API_VERSION || "v21.0";
const META_BASE_URL = `https://graph.facebook.com/${META_API_VERSION}`;
const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutos
export const MAX_CAMPAIGNS_LIMIT = 100;
export const ALLOWED_DATE_PRESETS = new Set(["today", "last_7d", "last_30d", "maximum"]);

export interface DashboardReportPayload {
  isMock: false;
  datePreset: string;
  limitApplied: number;
  summary: MetricSummary;
  today: MetricSummary;
  daily: DailyInsight[];
  campaigns: (CampaignInsight & { hasSales?: boolean })[];
  error?: string;
  fromCache?: boolean;
}

const globalDashboardCache = globalThis as unknown as {
  __metaDashboardCache?: Map<string, { payload: DashboardReportPayload; expiresAt: number }>;
};

function getCache() {
  if (!globalDashboardCache.__metaDashboardCache) {
    globalDashboardCache.__metaDashboardCache = new Map();
  }
  return globalDashboardCache.__metaDashboardCache;
}

export function createEmptySummary(): MetricSummary {
  return {
    spend: 0,
    revenue: 0,
    roas: 0,
    purchases: 0,
    leads: 0,
    messages: 0,
    messagingReplies: 0,
    messagingConnections: 0,
    costPerMessage: 0,
    costPerLead: 0,
    messageRate: 0,
    reach: 0,
    frequency: 0,
    clicks: 0,
    linkClicks: 0,
    landingPageViews: 0,
    postEngagement: 0,
    videoViews: 0,
    impressions: 0,
    cpc: 0,
    cpm: 0,
    ctr: 0,
  };
}

function mapInsightRowToSummary(insData: any): MetricSummary {
  if (!insData) return createEmptySummary();
  const actions = insData.actions || [];
  const actionValues = insData.action_values || [];

  const purchaseMatch = actions.find((a: any) => a.action_type?.includes("purchase"));
  const valueMatch = actionValues.find((a: any) => a.action_type?.includes("purchase"));
  const leadMatch = actions.find((a: any) => a.action_type?.includes("lead"));

  const spend = Number(insData.spend || 0);
  const revenue = valueMatch ? Number(valueMatch.value) : 0;
  const purchases = purchaseMatch ? Number(purchaseMatch.value) : 0;
  const leads = leadMatch ? Number(leadMatch.value) : 0;
  const clicks = Number(insData.clicks || 0);
  const impressions = Number(insData.impressions || 0);
  const reach = Number(insData.reach || 0);
  const frequency = Number(insData.frequency || (reach > 0 ? impressions / reach : 0));

  const messages = parseMessages(actions);
  const ext = parseExtendedActions(actions);
  const linkClicks = Number(insData.inline_link_clicks || ext.linkClicks || 0);
  const costPerMessage = messages > 0 ? Number((spend / messages).toFixed(2)) : 0;
  const costPerLead = leads > 0 ? Number((spend / leads).toFixed(2)) : 0;
  const messageRate = clicks > 0 && messages > 0 ? Number(((messages / clicks) * 100).toFixed(1)) : 0;
  const roas = spend > 0 ? Number((revenue / spend).toFixed(2)) : 0;

  return {
    spend,
    revenue,
    roas,
    purchases,
    leads,
    messages,
    messagingReplies: ext.messagingReplies,
    messagingConnections: ext.messagingConnections,
    costPerMessage,
    costPerLead,
    messageRate,
    reach,
    frequency: Number(frequency.toFixed(2)),
    clicks,
    linkClicks,
    landingPageViews: ext.landingPageViews,
    postEngagement: ext.postEngagement,
    videoViews: ext.videoViews,
    impressions,
    cpc: Number(insData.cpc || 0),
    cpm: Number(insData.cpm || 0),
    ctr: Number(insData.ctr || 0),
  };
}

export async function fetchMetaDashboardData(params: {
  adAccountId: string;
  token: string;
  datePreset?: string;
  forceRefresh?: boolean;
}): Promise<DashboardReportPayload> {
  const formattedId = formatAdAccountId(params.adAccountId);
  const datePreset =
    params.datePreset && ALLOWED_DATE_PRESETS.has(params.datePreset)
      ? params.datePreset
      : "maximum";
  const cacheKey = `${formattedId}:${datePreset}`;
  const cache = getCache();

  if (!params.forceRefresh) {
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return { ...cached.payload, fromCache: true };
    }
  }

  const encodedToken = encodeURIComponent(params.token);
  const dailyPreset =
    datePreset === "today" ? "last_7d" : datePreset === "maximum" ? "last_30d" : datePreset;

  const summaryFields =
    "spend,impressions,reach,frequency,clicks,inline_link_clicks,cpc,cpm,ctr,actions,action_values";

  // 1. Insights consolidados do período selecionado
  const insUrl = `${META_BASE_URL}/${formattedId}/insights?date_preset=${datePreset}&fields=${summaryFields}&access_token=${encodedToken}`;
  // 2. Insights de HOJE (para sempre exibir "Mensagens Hoje" e "Gasto Hoje")
  const todayUrl = `${META_BASE_URL}/${formattedId}/insights?date_preset=today&fields=${summaryFields}&access_token=${encodedToken}`;
  // 3. Insights diários para o gráfico temporal (limite seguro de 31 dias)
  const dailyUrl = `${META_BASE_URL}/${formattedId}/insights?date_preset=${dailyPreset}&time_increment=1&fields=spend,impressions,reach,clicks,inline_link_clicks,actions,action_values&limit=31&access_token=${encodedToken}`;
  // 4. Campanhas da conta com limite seguro de 100 campanhas
  const campUrl = `${META_BASE_URL}/${formattedId}/campaigns?fields=id,name,status,objective,insights.date_preset(${datePreset}){${summaryFields}}&limit=${MAX_CAMPAIGNS_LIMIT}&access_token=${encodedToken}`;

  const [insRes, todayRes, dailyRes, campRes] = await Promise.all([
    fetch(insUrl, { cache: "no-store" }),
    datePreset === "today" ? Promise.resolve(null) : fetch(todayUrl, { cache: "no-store" }),
    fetch(dailyUrl, { cache: "no-store" }),
    fetch(campUrl, { cache: "no-store" }),
  ]);

  const [insJson, todayJson, dailyJson, campJson] = await Promise.all([
    insRes.json(),
    todayRes ? todayRes.json() : Promise.resolve(null),
    dailyRes.json(),
    campRes.json(),
  ]);

  const apiError = insJson?.error || dailyJson?.error || campJson?.error;
  if (apiError) {
    return {
      isMock: false,
      datePreset,
      limitApplied: MAX_CAMPAIGNS_LIMIT,
      error: `Meta API: ${apiError.message}`,
      summary: createEmptySummary(),
      today: createEmptySummary(),
      daily: [],
      campaigns: [],
    };
  }

  const summary = mapInsightRowToSummary(insJson.data?.[0]);
  const today =
    datePreset === "today"
      ? summary
      : mapInsightRowToSummary(todayJson?.data?.[0]);

  const daily: DailyInsight[] = (dailyJson.data || []).map((item: any) => ({
    date: item.date_start,
    ...mapInsightRowToSummary(item),
  }));

  const campaigns = (campJson.data || []).map((camp: any) => {
    const metrics = mapInsightRowToSummary(camp.insights?.data?.[0]);
    return {
      id: camp.id,
      name: camp.name,
      status: camp.status,
      objective: camp.objective,
      ...metrics,
      hasSales: metrics.purchases > 0 || metrics.revenue > 0,
    };
  });

  const payload: DashboardReportPayload = {
    isMock: false,
    datePreset,
    limitApplied: MAX_CAMPAIGNS_LIMIT,
    summary,
    today,
    daily,
    campaigns,
  };

  if (cache.size >= 40) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(cacheKey, { payload, expiresAt: Date.now() + CACHE_TTL_MS });

  return payload;
}
