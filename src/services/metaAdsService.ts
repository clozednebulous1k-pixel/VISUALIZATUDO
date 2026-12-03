import { MetricSummary, CampaignInsight, DailyInsight } from "@/types";

const META_API_VERSION = process.env.META_API_VERSION || "v21.0";
const META_BASE_URL = `https://graph.facebook.com/${META_API_VERSION}`;

/**
 * Normaliza o ID da conta de anúncios para o formato esperado pela Meta (act_XXXXXXXXX)
 */
export function formatAdAccountId(rawId: string): string {
  const clean = rawId.trim().replace(/^act_/, "");
  return `act_${clean}`;
}

/**
 * Extrai valores de conversão (faturamento) e contagem de compras de um array de ações da Meta
 */
function parseActionsAndValues(actions?: Array<{ action_type: string; value: string | number }>) {
  if (!actions || !Array.isArray(actions)) return 0;
  
  // Tipos comuns de conversão de compra no Meta Ads
  const purchaseTypes = [
    "purchase",
    "omni_purchase",
    "web_purchase",
    "onsite_purchase",
  ];

  const match = actions.find((item) => purchaseTypes.includes(item.action_type));
  return match ? Number(match.value) : 0;
}

/**
 * Extrai quantidade de leads
 */
export function parseLeads(actions?: Array<{ action_type: string; value: string | number }>) {
  if (!actions || !Array.isArray(actions)) return 0;
  const leadTypes = ["lead", "omni_lead", "onsite_conversion.lead_grouped"];
  const match = actions.find((item) => leadTypes.includes(item.action_type));
  return match ? Number(match.value) : 0;
}

/**
 * Extrai quantidade de conversas/mensagens iniciadas (WhatsApp, Direct, Messenger)
 */
export function parseMessages(actions?: Array<{ action_type: string; value: string | number }>): number {
  if (!actions || !Array.isArray(actions)) return 0;
  const priorityTypes = [
    "onsite_conversion.messaging_conversation_started_7d",
    "messaging_conversation_started_7d",
    "onsite_conversion.total_messaging_connection",
    "onsite_conversion.messaging_first_reply",
    "messaging_first_reply",
  ];
  for (const type of priorityTypes) {
    const match = actions.find((item) => item.action_type === type);
    if (match) return Number(match.value || 0);
  }
  const fallback = actions.find((item) => item.action_type.includes("messaging_conversation_started"));
  return fallback ? Number(fallback.value || 0) : 0;
}

/**
 * Extrai métricas extras de ações da Meta (respostas, conexões de mensagem, cliques no link,
 * visualizações de página, engajamento e visualizações de vídeo)
 */
export function parseExtendedActions(actions?: Array<{ action_type: string; value: string | number }>) {
  if (!actions || !Array.isArray(actions)) {
    return {
      messagingReplies: 0,
      messagingConnections: 0,
      linkClicks: 0,
      landingPageViews: 0,
      postEngagement: 0,
      videoViews: 0,
    };
  }

  const findExact = (types: string[]) => {
    for (const t of types) {
      const m = actions.find((a) => a.action_type === t);
      if (m) return Number(m.value || 0);
    }
    return 0;
  };

  return {
    messagingReplies: findExact([
      "onsite_conversion.messaging_first_reply",
      "messaging_first_reply",
      "onsite_conversion.messaging_conversation_replied_7d",
    ]),
    messagingConnections: findExact([
      "onsite_conversion.total_messaging_connection",
      "onsite_conversion.messaging_user_depth_2_message_send",
    ]),
    linkClicks: findExact(["link_click", "outbound_click"]),
    landingPageViews: findExact(["landing_page_view", "omni_landing_page_view"]),
    postEngagement: findExact(["post_engagement", "page_engagement"]),
    videoViews: findExact(["video_view"]),
  };
}

/**
 * Busca todas as BMs e contas de anúncios às quais o token tem acesso
 */
export async function fetchUserAdAccounts(accessToken: string) {
  const url = `${META_BASE_URL}/me/adaccounts?fields=id,name,account_id,account_status,currency,timezone_name,business_name&limit=100&access_token=${accessToken}`;
  const response = await fetch(url);
  const data = await response.json();

  if (data.error) {
    throw new Error(`Meta API Error: ${data.error.message}`);
  }

  return data.data || [];
}

/**
 * Busca métricas consolidadas de uma conta para um período de datas específico
 * Ex: dateRange = { since: '2026-11-01', until: '2026-11-29' }
 */
export async function fetchAccountInsights(
  adAccountId: string,
  accessToken: string,
  dateRange: { since: string; until: string }
): Promise<MetricSummary> {
  const formattedId = formatAdAccountId(adAccountId);
  const fields = [
    "spend",
    "impressions",
    "reach",
    "clicks",
    "cpc",
    "cpm",
    "ctr",
    "actions",
    "action_values",
    "purchase_roas",
  ].join(",");

  const timeRange = JSON.stringify({
    since: dateRange.since,
    until: dateRange.until,
  });

  const url = `${META_BASE_URL}/${formattedId}/insights?fields=${fields}&time_range=${encodeURIComponent(
    timeRange
  )}&access_token=${accessToken}`;

  const response = await fetch(url);
  const json = await response.json();

  if (json.error) {
    throw new Error(`Meta API Error [${json.error.code}]: ${json.error.message}`);
  }

  const row = json.data?.[0];
  if (!row) {
    return {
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
    };
  }

  const spend = Number(row.spend || 0);
  const revenue = parseActionsAndValues(row.action_values);
  const purchases = parseActionsAndValues(row.actions);
  const leads = parseLeads(row.actions);
  const messages = parseMessages(row.actions);
  const costPerMessage = messages > 0 ? Number((spend / messages).toFixed(2)) : 0;
  const roas = spend > 0 ? Number((revenue / spend).toFixed(2)) : 0;

  return {
    spend,
    revenue,
    roas,
    purchases,
    leads,
    messages,
    costPerMessage,
    reach: Number(row.reach || 0),
    clicks: Number(row.clicks || 0),
    impressions: Number(row.impressions || 0),
    cpc: Number(row.cpc || 0),
    cpm: Number(row.cpm || 0),
    ctr: Number(row.ctr || 0),
  };
}

/**
 * Busca métricas diárias para construção de gráficos temporais
 */
export async function fetchDailyInsights(
  adAccountId: string,
  accessToken: string,
  dateRange: { since: string; until: string }
): Promise<DailyInsight[]> {
  const formattedId = formatAdAccountId(adAccountId);
  const fields = "spend,clicks,impressions,reach,actions,action_values";
  const timeRange = JSON.stringify({
    since: dateRange.since,
    until: dateRange.until,
  });

  const url = `${META_BASE_URL}/${formattedId}/insights?fields=${fields}&time_range=${encodeURIComponent(
    timeRange
  )}&time_increment=1&access_token=${accessToken}`;

  const response = await fetch(url);
  const json = await response.json();

  if (json.error) {
    throw new Error(`Meta API Error: ${json.error.message}`);
  }

  const list = json.data || [];
  return list.map((item: any) => {
    const spend = Number(item.spend || 0);
    const revenue = parseActionsAndValues(item.action_values);
    const purchases = parseActionsAndValues(item.actions);
    const leads = parseLeads(item.actions);
    const messages = parseMessages(item.actions);
    const costPerMessage = messages > 0 ? Number((spend / messages).toFixed(2)) : 0;
    const roas = spend > 0 ? Number((revenue / spend).toFixed(2)) : 0;

    return {
      date: item.date_start,
      spend,
      revenue,
      roas,
      purchases,
      leads,
      messages,
      costPerMessage,
      reach: Number(item.reach || 0),
      clicks: Number(item.clicks || 0),
      impressions: Number(item.impressions || 0),
      cpc: Number(item.cpc || 0),
      cpm: Number(item.cpm || 0),
      ctr: Number(item.ctr || 0),
    };
  });
}

/**
 * Busca todas as campanhas da conta com suas respectivas métricas detalhadas
 */
export async function fetchCampaignsList(
  adAccountId: string,
  accessToken: string,
  dateRange: { since: string; until: string }
): Promise<CampaignInsight[]> {
  const formattedId = formatAdAccountId(adAccountId);
  const timeRange = JSON.stringify({
    since: dateRange.since,
    until: dateRange.until,
  });

  const url = `${META_BASE_URL}/${formattedId}/campaigns?fields=id,name,status,objective,insights.time_range(${encodeURIComponent(
    timeRange
  )}){spend,clicks,impressions,reach,cpc,cpm,ctr,actions,action_values}&limit=100&access_token=${accessToken}`;

  const response = await fetch(url);
  const json = await response.json();

  if (json.error) {
    throw new Error(`Meta API Error: ${json.error.message}`);
  }

  const campaigns = json.data || [];

  return campaigns.map((camp: any) => {
    const ins = camp.insights?.data?.[0] || {};
    const spend = Number(ins.spend || 0);
    const revenue = parseActionsAndValues(ins.action_values);
    const purchases = parseActionsAndValues(ins.actions);
    const leads = parseLeads(ins.actions);
    const messages = parseMessages(ins.actions);
    const costPerMessage = messages > 0 ? Number((spend / messages).toFixed(2)) : 0;
    const roas = spend > 0 ? Number((revenue / spend).toFixed(2)) : 0;

    return {
      id: camp.id,
      name: camp.name,
      status: camp.status,
      objective: camp.objective,
      spend,
      revenue,
      roas,
      purchases,
      leads,
      messages,
      costPerMessage,
      reach: Number(ins.reach || 0),
      clicks: Number(ins.clicks || 0),
      impressions: Number(ins.impressions || 0),
      cpc: Number(ins.cpc || 0),
      cpm: Number(ins.cpm || 0),
      ctr: Number(ins.ctr || 0),
    };
  });
}
