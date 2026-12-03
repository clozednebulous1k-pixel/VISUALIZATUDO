export type UserRole = "ADMIN" | "CLIENT";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  companyId?: string; // Obrigatório se role === "CLIENT"
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  document?: string; // CNPJ / CPF
  adAccountId: string; // Ex: act_123456789
  adAccountName?: string;
  businessManagerId?: string;
  active: boolean;
  currency?: string;
  timezone?: string;
  connectedVia?: "oauth" | "manual" | "env";
  connectedByName?: string;
  hasCustomToken?: boolean;
  tokenExpiresAt?: string;
  createdAt: string;
}

export interface MetricSummary {
  spend: number;
  revenue: number;
  roas: number;
  purchases: number;
  leads: number;
  messages: number;
  messagingReplies?: number;
  messagingConnections?: number;
  costPerMessage: number;
  costPerLead?: number;
  messageRate?: number; // % de cliques que viraram mensagem
  reach: number;
  frequency?: number;
  clicks: number;
  linkClicks?: number;
  landingPageViews?: number;
  postEngagement?: number;
  videoViews?: number;
  impressions: number;
  cpc: number;
  cpm: number;
  ctr: number;
}

export interface DailyInsight extends MetricSummary {
  date: string;
}

export interface CampaignInsight extends MetricSummary {
  id: string;
  name: string;
  status: "ACTIVE" | "PAUSED" | "ARCHIVED" | string;
  objective?: string;
}
