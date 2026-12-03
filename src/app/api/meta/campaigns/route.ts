import { connection, NextResponse } from "next/server";
import { formatAdAccountId, parseMessages } from "@/services/metaAdsService";
import { resolveTokenForAccount } from "@/services/connectedAccountsStore";
import { readConnectedAccountsCookie } from "@/lib/metaOAuth";

const META_API_VERSION = process.env.META_API_VERSION || "v21.0";
const META_BASE_URL = `https://graph.facebook.com/${META_API_VERSION}`;
const CAMPAIGNS_CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutos
const MAX_CAMPAIGNS_LIMIT = 100;
const ALLOWED_PRESETS = new Set(["today", "last_7d", "last_30d", "maximum"]);

// Armazenamento local de novas campanhas criadas pelo Dono/Admin
let createdCustomCampaigns: Record<string, any[]> = {};

const globalCampaignsCache = globalThis as unknown as {
  __metaCampaignsCache?: Map<string, { items: any[]; expiresAt: number }>;
};

function getCampaignsCache() {
  if (!globalCampaignsCache.__metaCampaignsCache) {
    globalCampaignsCache.__metaCampaignsCache = new Map();
  }
  return globalCampaignsCache.__metaCampaignsCache;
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
  const cache = getCampaignsCache();

  let apiCampaigns: any[] = [];
  const cached = !forceRefresh ? cache.get(cacheKey) : undefined;

  if (cached && cached.expiresAt > Date.now()) {
    apiCampaigns = cached.items;
  } else {
    const cookieMatch = readConnectedAccountsCookie(request).find(
      (a) => formatAdAccountId(a.adAccountId) === normalizedId
    );
    const token = cookieMatch?.accessToken || (await resolveTokenForAccount(adAccountId));

    if (token) {
      try {
        const formattedId = normalizedId;
        const url = `${META_BASE_URL}/${formattedId}/campaigns?fields=id,name,status,objective,effective_status,insights.date_preset(${datePreset}){spend,clicks,impressions,reach,cpc,cpm,ctr,actions,action_values}&limit=${MAX_CAMPAIGNS_LIMIT}&access_token=${encodeURIComponent(token)}`;
        const res = await fetch(url, { cache: "no-store" });
        const json = await res.json();
        if (json.data) {
          apiCampaigns = json.data.map((camp: any) => {
            const ins = camp.insights?.data?.[0] || {};
            const actions = ins.actions || [];
            const actionValues = ins.action_values || [];

            const purchaseMatch = actions.find((a: any) => a.action_type.includes("purchase"));
            const valueMatch = actionValues.find((a: any) => a.action_type.includes("purchase"));
            const leadMatch = actions.find((a: any) => a.action_type.includes("lead"));

            const spend = Number(ins.spend || 0);
            const revenue = valueMatch ? Number(valueMatch.value) : 0;
            const purchases = purchaseMatch ? Number(purchaseMatch.value) : 0;
            const leads = leadMatch ? Number(leadMatch.value) : 0;
            const messages = parseMessages(actions);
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
              hasSales: purchases > 0 || revenue > 0,
            };
          });

          if (cache.size >= 40) {
            const oldestKey = cache.keys().next().value;
            if (oldestKey) cache.delete(oldestKey);
          }
          cache.set(cacheKey, { items: apiCampaigns, expiresAt: Date.now() + CAMPAIGNS_CACHE_TTL_MS });
        }
      } catch (e) {
        console.error(e);
      }
    }
  }

  // Mescla com campanhas adicionadas pelo Admin
  const localList = createdCustomCampaigns[adAccountId] || [];
  const all = [...localList, ...apiCampaigns];

  return NextResponse.json(all);
}

// Criação de nova campanha pelo Admin / Dono do sistema
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { adAccountId, name, spend, revenue, purchases, leads, messages, objective } = body;
    const accountId = adAccountId || "act_1778751136912169";

    if (!createdCustomCampaigns[accountId]) {
      createdCustomCampaigns[accountId] = [];
    }

    const calculatedSpend = Number(spend) || 0;
    const calculatedRevenue = Number(revenue) || 0;
    const calculatedPurchases = Number(purchases) || 0;
    const calculatedLeads = Number(leads) || 0;
    const calculatedMessages = Number(messages) || 0;
    const calculatedCostPerMessage =
      calculatedMessages > 0 ? Number((calculatedSpend / calculatedMessages).toFixed(2)) : 0;
    const calculatedRoas = calculatedSpend > 0 ? Number((calculatedRevenue / calculatedSpend).toFixed(2)) : 0;
    const clicks = Math.floor(calculatedSpend > 0 ? calculatedSpend / 1.15 : 120);
    const impressions = clicks * 40;
    const reach = Math.floor(impressions * 0.78);

    const newCamp = {
      id: `camp_${Date.now()}`,
      name: name || "Nova Campanha Admin",
      status: "ACTIVE",
      objective: objective || "OUTCOME_SALES",
      spend: calculatedSpend,
      revenue: calculatedRevenue,
      roas: calculatedRoas,
      purchases: calculatedPurchases,
      leads: calculatedLeads,
      messages: calculatedMessages,
      costPerMessage: calculatedCostPerMessage,
      reach,
      clicks,
      impressions,
      cpc: Number((calculatedSpend / (clicks || 1)).toFixed(2)),
      cpm: Number(((calculatedSpend / (impressions || 1)) * 1000).toFixed(2)),
      ctr: 2.5,
      hasSales: calculatedPurchases > 0 || calculatedRevenue > 0,
    };

    createdCustomCampaigns[accountId].unshift(newCamp);

    return NextResponse.json({ success: true, campaign: newCamp });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Exclusão de campanha pelo Admin
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const adAccountId = searchParams.get("adAccountId") || "act_1778751136912169";

    if (createdCustomCampaigns[adAccountId]) {
      createdCustomCampaigns[adAccountId] = createdCustomCampaigns[adAccountId].filter((c) => c.id !== id);
    }

    return NextResponse.json({ success: true, deletedId: id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
