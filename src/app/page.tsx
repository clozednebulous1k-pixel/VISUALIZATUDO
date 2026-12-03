"use client";

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { 
  TrendingUp, 
  ArrowUpRight, 
  LogOut, 
  ChevronDown, 
  BarChart3, 
  Search, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  X,
  Target,
  ShoppingBag,
  DollarSign,
  MousePointer,
  Eye,
  RefreshCw,
  UserPlus,
  AlertTriangle,
  Copy,
  Check,
  Link2,
  MessageCircle,
  Share2,
  ExternalLink,
  Calendar
} from "lucide-react";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from "recharts";
import { MetricSummary, CampaignInsight, DailyInsight, Company } from "@/types";

interface PendingOAuthData {
  fbUser: { id: string; name: string };
  tokenExpiresAt?: string;
  accounts: Array<{
    id: string;
    accountId: string;
    name: string;
    active: boolean;
    currency?: string;
    timezone?: string;
    businessName?: string;
  }>;
}

function FacebookIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

export default function DashboardPage() {
  const { user, login, logout } = useAuth();

  const [companies, setCompanies] = useState<Company[]>([
    {
      id: "act_1778751136912169",
      name: "Conta 01 - Alívio Ativo",
      adAccountId: "act_1778751136912169",
      active: true,
      createdAt: "2026-01-15",
    },
    {
      id: "act_2252482918830875",
      name: "Alessandro Silva",
      adAccountId: "act_2252482918830875",
      active: true,
      createdAt: "2026-02-10",
    },
  ]);

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("act_1778751136912169");
  const [activeTab, setActiveTab] = useState<"dashboard" | "clients">("dashboard");

  // Login States
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginRole, setLoginRole] = useState<"ADMIN" | "CLIENT">("ADMIN");
  const [loginCompanyId, setLoginCompanyId] = useState("act_1778751136912169");
  const [savedLoginActive, setSavedLoginActive] = useState(false);

  // Metrics States
  const [loading, setLoading] = useState(true);
  const [datePreset, setDatePreset] = useState<"today" | "last_7d" | "last_30d" | "maximum">("maximum");
  const [chartMode, setChartMode] = useState<"messages" | "revenue">("messages");
  const [summary, setSummary] = useState<MetricSummary | null>(null);
  const [todaySummary, setTodaySummary] = useState<MetricSummary | null>(null);
  const [dailyData, setDailyData] = useState<DailyInsight[]>([]);
  const [campaigns, setCampaigns] = useState<(CampaignInsight & { hasSales?: boolean })[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [insightsError, setInsightsError] = useState<string | null>(null);
  const loadSeqRef = useRef(0);

  // Modal Link de Relatório Compartilhável (somente leitura para o cliente do cliente)
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  // Admin Modals
  const [isCampModalOpen, setIsCampModalOpen] = useState(false);
  const [newCampName, setNewCampName] = useState("");
  const [newCampSpend, setNewCampSpend] = useState("");
  const [newCampRevenue, setNewCampRevenue] = useState("");
  const [newCampPurchases, setNewCampPurchases] = useState("");
  const [newCampLeads, setNewCampLeads] = useState("");
  const [newCampObjective, setNewCampObjective] = useState("OUTCOME_SALES");

  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientPassword, setNewClientPassword] = useState("");
  const [newClientCompany, setNewClientCompany] = useState("act_1778751136912169");
  const [clientsList, setClientsList] = useState<any[]>([]);

  // Modal Conectar Nova BM / Conta de Anúncios
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [newAccountName, setNewAccountName] = useState("");
  const [newAccountId, setNewAccountId] = useState("");
  const [newAccountToken, setNewAccountToken] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);

  // Meta OAuth (Conectar com Facebook)
  const [oauthStatus, setOauthStatus] = useState<{ configured: boolean; redirectUri: string }>({
    configured: false,
    redirectUri: "",
  });
  const [copiedRedirectUri, setCopiedRedirectUri] = useState(false);
  const [oauthBanner, setOauthBanner] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isOAuthPickerOpen, setIsOAuthPickerOpen] = useState(false);
  const [oauthPendingLoading, setOauthPendingLoading] = useState(false);
  const [pendingOAuthData, setPendingOAuthData] = useState<PendingOAuthData | null>(null);
  const [selectedOAuthIds, setSelectedOAuthIds] = useState<string[]>([]);
  const [isConfirmingOAuth, setIsConfirmingOAuth] = useState(false);
  const [oauthSearchTerm, setOauthSearchTerm] = useState("");
  const [oauthConfirmError, setOauthConfirmError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem("visualizatudo_saved_login");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.email) setLoginEmail(parsed.email);
        if (parsed.role === "ADMIN" || parsed.role === "CLIENT") setLoginRole(parsed.role);
        if (parsed.companyId) setLoginCompanyId(parsed.companyId);
        setSavedLoginActive(true);
      }
    } catch {
      // ignora
    }
  }, []);

  useEffect(() => {
    if (user && user.role === "CLIENT" && user.companyId) {
      setSelectedCompanyId(user.companyId);
    }
  }, [user]);

  // Verifica status do Meta OAuth e trata retorno do Facebook (?meta_oauth=select ou ?meta_oauth_error=...)
  useEffect(() => {
    fetch("/api/meta/oauth/status")
      .then((res) => res.json())
      .then((data) => {
        if (typeof data?.configured === "boolean") {
          setOauthStatus({
            configured: data.configured,
            redirectUri: data.redirectUri || "",
          });
        }
      })
      .catch(() => {});

    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const oauthAction = params.get("meta_oauth");
    const oauthError = params.get("meta_oauth_error");
    const oauthDetail = params.get("meta_oauth_detail");

    if (oauthAction === "select") {
      window.history.replaceState({}, "", window.location.pathname);
      setIsOAuthPickerOpen(true);
      setOauthPendingLoading(true);
      fetch("/api/meta/oauth/pending")
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Sessão do Facebook expirada.");
          setPendingOAuthData(data);
          setOauthConfirmError(null);
          setOauthSearchTerm("");
          const accountsList = data.accounts || [];
          if (accountsList.length <= 3) {
            const defaultSelected = accountsList
              .filter((acc: any) => acc.active)
              .map((acc: any) => acc.id);
            setSelectedOAuthIds(
              defaultSelected.length > 0
                ? defaultSelected
                : accountsList.slice(0, 1).map((acc: any) => acc.id)
            );
          } else {
            setSelectedOAuthIds([]);
          }
        })
        .catch((err: any) => {
          setIsOAuthPickerOpen(false);
          setOauthBanner({
            type: "error",
            message: err?.message || "Não foi possível carregar as contas do Facebook.",
          });
        })
        .finally(() => setOauthPendingLoading(false));
    } else if (oauthError) {
      window.history.replaceState({}, "", window.location.pathname);
      const messages: Record<string, string> = {
        missing_config:
          "Configure META_APP_ID e META_APP_SECRET no arquivo .env.local para ativar o botão Conectar com Facebook.",
        cancelled: "Conexão com o Facebook cancelada pelo usuário.",
        invalid_state: "Sessão de segurança OAuth expirada. Clique em Conectar com Facebook novamente.",
        missing_code: "O Facebook não retornou o código de autorização.",
        oauth_denied: oauthDetail || "Permissão negada no login do Facebook.",
        exchange_failed: oauthDetail || "Erro ao autenticar conta com a Meta API.",
      };
      setOauthBanner({
        type: "error",
        message: messages[oauthError] || oauthDetail || "Erro ao conectar com o Facebook.",
      });
    }
  }, []);

  const currentCompany = companies.find((c) => c.id === selectedCompanyId) || companies[0];

  const loadData = async (
    overrideAccountId?: string,
    overridePreset?: "today" | "last_7d" | "last_30d" | "maximum",
    forceRefresh = false
  ) => {
    if (!user) return;
    const targetAccountId = overrideAccountId || selectedCompanyId || currentCompany?.adAccountId;
    const activePreset = overridePreset || datePreset;
    const refreshParam = forceRefresh ? "&refresh=1" : "";
    const reqSeq = ++loadSeqRef.current;
    setLoading(true);
    setInsightsError(null);
    try {
      const [insightsRes, campsRes, clientsRes, accountsRes] = await Promise.all([
        fetch(`/api/meta/insights?adAccountId=${encodeURIComponent(targetAccountId)}&datePreset=${activePreset}${refreshParam}`),
        fetch(`/api/meta/campaigns?adAccountId=${encodeURIComponent(targetAccountId)}&datePreset=${activePreset}${refreshParam}`),
        fetch(`/api/admin/clients`),
        fetch(`/api/meta/accounts`),
      ]);

      const [insightsData, campsData, clientsData, accountsData] = await Promise.all([
        insightsRes.json(),
        campsRes.json(),
        clientsRes.json(),
        accountsRes.json(),
      ]);

      // Ignora respostas atrasadas de uma conta anterior (evita erro antigo sobrescrever a conta atual)
      if (reqSeq !== loadSeqRef.current) return;

      if (insightsData.error) {
        setInsightsError(insightsData.error);
      } else {
        setInsightsError(null);
      }
      setSummary(insightsData.summary || null);
      setTodaySummary(insightsData.today || null);
      setDailyData(insightsData.daily || []);
      setCampaigns(
        Array.isArray(campsData) && campsData.length > 0
          ? campsData
          : insightsData.campaigns || []
      );
      if (clientsData.clients) setClientsList(clientsData.clients);
      if (accountsData.accounts && accountsData.accounts.length > 0) {
        setCompanies(accountsData.accounts);
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (reqSeq === loadSeqRef.current) {
        setLoading(false);
      }
    }
  };

  const handleGenerateShareLink = async () => {
    const targetId = currentCompany?.adAccountId || selectedCompanyId;
    const targetName = currentCompany?.name || targetId;
    setIsShareModalOpen(true);
    setShareLoading(true);
    setShareError(null);
    setShareUrl("");
    setShareCopied(false);

    try {
      const res = await fetch("/api/meta/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adAccountId: targetId,
          accountName: targetName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Não foi possível gerar o link do relatório.");
      }
      setShareUrl(data.shareUrl);
    } catch (err: any) {
      setShareError(err?.message || "Erro ao gerar link compartilhável.");
    } finally {
      setShareLoading(false);
    }
  };

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      // ignora
    }
  };

  const handleStartFacebookOAuth = () => {
    if (!oauthStatus.configured) {
      setIsConnectModalOpen(true);
      setOauthBanner({
        type: "error",
        message:
          "Configure META_APP_ID e META_APP_SECRET no .env.local e cadastre a URI de redirecionamento no Meta for Developers.",
      });
      return;
    }
    window.location.href = "/api/meta/oauth/start";
  };

  const handleToggleOAuthAccount = (id: string) => {
    setSelectedOAuthIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCancelOAuthPicker = async () => {
    setIsOAuthPickerOpen(false);
    setPendingOAuthData(null);
    setSelectedOAuthIds([]);
    try {
      await fetch("/api/meta/oauth/pending", { method: "DELETE" });
    } catch {
      // ignora
    }
  };

  const handleConfirmOAuthAccounts = async () => {
    if (selectedOAuthIds.length === 0) return;
    setIsConfirmingOAuth(true);
    setOauthConfirmError(null);
    try {
      const res = await fetch("/api/meta/oauth/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedAccountIds: selectedOAuthIds }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erro ao salvar contas conectadas.");
      }

      const newlyConnected: Company[] = data.connectedAccounts || [];
      const firstConnected = newlyConnected[0];
      const fbUserName = pendingOAuthData?.fbUser?.name;
      const fbUserId = pendingOAuthData?.fbUser?.id;

      // Atualiza imediatamente a lista de empresas com as contas recém-conectadas
      if (newlyConnected.length > 0) {
        setCompanies((prev) => {
          const map = new Map<string, Company>();
          for (const acc of newlyConnected) map.set(acc.adAccountId, acc);
          for (const acc of prev) {
            if (!map.has(acc.adAccountId)) map.set(acc.adAccountId, acc);
          }
          return Array.from(map.values());
        });
      }

      setIsOAuthPickerOpen(false);
      setPendingOAuthData(null);
      setSelectedOAuthIds([]);
      setOauthSearchTerm("");
      setOauthConfirmError(null);

      setOauthBanner({
        type: "success",
        message: `${newlyConnected.length} conta(s) de anúncios conectada(s) via Facebook com sucesso!`,
      });

      if (!user && firstConnected?.adAccountId) {
        login(
          `${fbUserId || "conta"}@meta.facebook`,
          "CLIENT",
          firstConnected.adAccountId,
          fbUserName || firstConnected.name
        );
        setSelectedCompanyId(firstConnected.adAccountId);
      } else if (user && user.role === "CLIENT" && firstConnected?.adAccountId) {
        // Atualiza a conta vinculada à sessão do cliente para abrir a nova conta conectada
        login(user.email, "CLIENT", firstConnected.adAccountId, user.name);
        setSelectedCompanyId(firstConnected.adAccountId);
        await loadData(firstConnected.adAccountId);
      } else if (firstConnected?.adAccountId) {
        setSelectedCompanyId(firstConnected.adAccountId);
        await loadData(firstConnected.adAccountId);
      } else {
        await loadData();
      }
    } catch (err: any) {
      const msg = err?.message || "Erro ao finalizar conexão com o Facebook.";
      setOauthConfirmError(msg);
      setOauthBanner({
        type: "error",
        message: msg,
      });
    } finally {
      setIsConfirmingOAuth(false);
    }
  };

  const handleDisconnectAccount = async (accountId: string, accountName: string) => {
    if (!confirm(`Desconectar a conta "${accountName}" (${accountId})?`)) return;
    try {
      await fetch(`/api/meta/accounts?id=${encodeURIComponent(accountId)}`, {
        method: "DELETE",
      });
      await loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCopyRedirectUri = async () => {
    if (!oauthStatus.redirectUri) return;
    try {
      await navigator.clipboard.writeText(oauthStatus.redirectUri);
      setCopiedRedirectUri(true);
      setTimeout(() => setCopiedRedirectUri(false), 2000);
    } catch {
      // ignora
    }
  };

  const handleConnectAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccountId || !newAccountName) return;

    setIsConnecting(true);
    try {
      const res = await fetch("/api/meta/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newAccountName,
          adAccountId: newAccountId,
          customToken: newAccountToken || undefined,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setNewAccountName("");
        setNewAccountId("");
        setNewAccountToken("");
        setIsConnectModalOpen(false);
        setSelectedCompanyId(data.account.adAccountId);
        await loadData(data.account.adAccountId);
        setOauthBanner({
          type: "success",
          message: `Conta ${data.account.name} conectada com sucesso!`,
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsConnecting(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCompanyId, user, datePreset]);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampName) return;

    try {
      await fetch("/api/meta/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adAccountId: currentCompany.adAccountId,
          name: newCampName,
          spend: Number(newCampSpend) || 0,
          revenue: Number(newCampRevenue) || 0,
          purchases: Number(newCampPurchases) || 0,
          leads: Number(newCampLeads) || 0,
          objective: newCampObjective,
        }),
      });

      setNewCampName("");
      setNewCampSpend("");
      setNewCampRevenue("");
      setNewCampPurchases("");
      setNewCampLeads("");
      setIsCampModalOpen(false);
      await loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteCampaign = async (id: string, name: string) => {
    if (!confirm(`Remover campanha "${name}"?`)) return;
    try {
      await fetch(`/api/meta/campaigns?id=${id}&adAccountId=${currentCompany.adAccountId}`, {
        method: "DELETE",
      });
      await loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientEmail || !newClientName) return;

    try {
      await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newClientName,
          email: newClientEmail,
          password: newClientPassword || "123456",
          companyId: newClientCompany,
        }),
      });

      setNewClientName("");
      setNewClientEmail("");
      setNewClientPassword("");
      setIsClientModalOpen(false);
      await loadData();
      alert("Acesso do cliente criado com sucesso!");
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleSaveLogin = () => {
    if (savedLoginActive) {
      localStorage.removeItem("visualizatudo_saved_login");
      setSavedLoginActive(false);
      setOauthBanner({
        type: "success",
        message: "Login salvo removido deste navegador.",
      });
    } else {
      const emailToSave =
        loginEmail.trim() || (loginRole === "ADMIN" ? "dono@sistema.com" : "cliente@empresa.com");
      localStorage.setItem(
        "visualizatudo_saved_login",
        JSON.stringify({
          email: emailToSave,
          role: loginRole,
          companyId: loginCompanyId,
          savedAt: new Date().toISOString(),
        })
      );
      if (!loginEmail.trim()) setLoginEmail(emailToSave);
      setSavedLoginActive(true);
      setOauthBanner({
        type: "success",
        message: "Login salvo neste navegador! Na próxima vez seus dados já estarão preenchidos.",
      });
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const email = loginEmail.trim() || (loginRole === "ADMIN" ? "dono@sistema.com" : "cliente@empresa.com");
    if (savedLoginActive) {
      localStorage.setItem(
        "visualizatudo_saved_login",
        JSON.stringify({
          email,
          role: loginRole,
          companyId: loginCompanyId,
          savedAt: new Date().toISOString(),
        })
      );
    }
    login(email, loginRole, loginCompanyId);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(val);
  };

  const formatCurrencyDecimals = (val: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);
  };

  // Traqueamento e Estatísticas
  const activeCount = campaigns.filter((c) => c.status === "ACTIVE").length;
  const soldCount = campaigns.filter((c) => c.purchases > 0 || c.revenue > 0).length;
  const msgCampCount = campaigns.filter((c) => (c.messages || 0) > 0).length;
  const totalMessagesCount = summary?.messages || campaigns.reduce((acc, c) => acc + (c.messages || 0), 0);

  const filteredCampaigns = campaigns.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Modal de seleção de contas de anúncios após login OAuth no Facebook
  const oauthPickerModal = isOAuthPickerOpen ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xl">
      <div className="apple-liquid-glass rounded-[32px] p-6 w-full max-w-xl space-y-5 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#1877F2] flex items-center justify-center text-white shrink-0">
              <FacebookIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Selecionar Contas Meta Ads</h3>
              <p className="text-xs text-[#a1a1a6]">
                {pendingOAuthData
                  ? `Logado como ${pendingOAuthData.fbUser.name} • Escolha quais contas conectar`
                  : "Carregando suas contas de anúncios do Facebook..."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancelOAuthPicker}
            className="p-1.5 text-[#a1a1a6] hover:text-white rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {oauthPendingLoading ? (
          <div className="py-12 text-center space-y-3">
            <RefreshCw className="w-6 h-6 text-[#1877F2] animate-spin mx-auto" />
            <p className="text-xs text-[#a1a1a6]">Buscando contas de anúncios disponíveis...</p>
          </div>
        ) : pendingOAuthData && pendingOAuthData.accounts.length > 0 ? (
          <>
            <div className="relative">
              <Search className="w-4 h-4 text-[#a1a1a6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar conta pelo nome ou ID (act_...)"
                value={oauthSearchTerm}
                onChange={(e) => setOauthSearchTerm(e.target.value)}
                className="w-full apple-input-glass rounded-2xl pl-9 pr-4 py-2.5 text-xs text-white placeholder-[#a1a1a6] outline-none"
              />
            </div>

            {oauthConfirmError && (
              <div className="rounded-2xl p-3 bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{oauthConfirmError}</span>
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-[#a1a1a6]">
              <span>
                {pendingOAuthData.accounts.length} conta(s) encontrada(s) •{" "}
                <strong className="text-white">{selectedOAuthIds.length}</strong> selecionada(s)
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedOAuthIds(pendingOAuthData.accounts.map((a) => a.id))}
                  className="text-blue-400 hover:text-blue-300 font-semibold"
                >
                  Selecionar todas
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOAuthIds([])}
                  className="text-[#a1a1a6] hover:text-white"
                >
                  Limpar
                </button>
              </div>
            </div>

            <div className="space-y-2 overflow-y-auto pr-1 max-h-72">
              {pendingOAuthData.accounts
                .filter((acc) => {
                  const q = oauthSearchTerm.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    acc.name.toLowerCase().includes(q) ||
                    acc.id.toLowerCase().includes(q) ||
                    (acc.businessName || "").toLowerCase().includes(q)
                  );
                })
                .map((acc) => {
                const checked = selectedOAuthIds.includes(acc.id);
                return (
                  <label
                    key={acc.id}
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border cursor-pointer transition ${
                      checked
                        ? "bg-[#1877F2]/15 border-[#1877F2]/60"
                        : "bg-white/[0.03] border-white/10 hover:bg-white/[0.06]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleOAuthAccount(acc.id)}
                        className="w-4 h-4 accent-[#1877F2] rounded cursor-pointer shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{acc.name}</p>
                        <p className="text-[11px] text-[#a1a1a6] font-mono truncate">
                          {acc.id} {acc.currency ? `• ${acc.currency}` : ""}
                          {acc.businessName ? ` • ${acc.businessName}` : ""}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold shrink-0 ${
                        acc.active
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-white/10 text-neutral-400"
                      }`}
                    >
                      {acc.active ? "Ativa" : "Inativa"}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={handleCancelOAuthPicker}
                className="px-4 py-2 text-xs text-[#a1a1a6] hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={selectedOAuthIds.length === 0 || isConfirmingOAuth}
                onClick={handleConfirmOAuthAccounts}
                className="px-6 py-2.5 rounded-2xl bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white text-xs font-bold transition shadow-lg"
              >
                {isConfirmingOAuth
                  ? "Conectando..."
                  : `Conectar ${selectedOAuthIds.length} conta${selectedOAuthIds.length === 1 ? "" : "s"}`}
              </button>
            </div>
          </>
        ) : (
          <div className="py-8 text-center space-y-3">
            <AlertTriangle className="w-7 h-7 text-amber-400 mx-auto" />
            <p className="text-xs text-white font-semibold">
              Nenhuma conta de anúncios encontrada neste perfil do Facebook.
            </p>
            <p className="text-[11px] text-[#a1a1a6]">
              Verifique se este perfil tem acesso ao Gerenciador de Anúncios (Meta Ads) e concedeu permissão de leitura.
            </p>
            <button
              type="button"
              onClick={handleCancelOAuthPicker}
              className="mt-2 px-5 py-2 rounded-2xl bg-white/10 text-white text-xs font-semibold hover:bg-white/15"
            >
              Fechar
            </button>
          </div>
        )}
      </div>
    </div>
  ) : null;

  // -------------------------------------------------------------
  // TELA DE LOGIN DARK GLASS
  // -------------------------------------------------------------
  if (!user) {
    return (
      <div className="min-h-screen bg-[#070709] text-[#f5f5f7] flex items-center justify-center p-6 relative overflow-hidden font-sans">
        <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-blue-600/10 rounded-full blur-[140px] pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/3 w-96 h-96 bg-emerald-600/10 rounded-full blur-[140px] pointer-events-none"></div>

        <div className="w-full max-w-md apple-liquid-glass rounded-[32px] p-8 space-y-6 relative z-10">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-full apple-pill-glass mx-auto flex items-center justify-center shadow-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">VisualizarTudo</h1>
            <p className="text-xs text-[#a1a1a6]">Hub de Traqueamento & Performance Meta Ads</p>
          </div>

          {oauthBanner && (
            <div
              className={`rounded-2xl p-3.5 text-xs flex items-start justify-between gap-3 border ${
                oauthBanner.type === "success"
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-200"
                  : "bg-amber-500/15 border-amber-500/30 text-amber-200"
              }`}
            >
              <span>{oauthBanner.message}</span>
              <button
                type="button"
                onClick={() => setOauthBanner(null)}
                className="text-current opacity-70 hover:opacity-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="flex apple-pill-glass p-1 rounded-full text-xs">
              <button
                type="button"
                onClick={() => setLoginRole("ADMIN")}
                className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition ${
                  loginRole === "ADMIN" ? "apple-pill-active" : "apple-pill-inactive"
                }`}
              >
                👑 Dono / Admin
              </button>
              <button
                type="button"
                onClick={() => setLoginRole("CLIENT")}
                className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition ${
                  loginRole === "CLIENT" ? "apple-pill-active" : "apple-pill-inactive"
                }`}
              >
                🏢 Empresa Cliente
              </button>
            </div>

            {loginRole === "CLIENT" && (
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Conta / Empresa</label>
                <select
                  value={loginCompanyId}
                  onChange={(e) => setLoginCompanyId(e.target.value)}
                  className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none cursor-pointer"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#161617] text-white">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">E-mail</label>
              <input
                type="email"
                autoComplete="email"
                placeholder={loginRole === "ADMIN" ? "dono@sistema.com" : "diretoria@empresa.com"}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white placeholder-[#6e6e73] outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Senha</label>
              <input
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white placeholder-[#6e6e73] outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition shadow-lg mt-2"
            >
              {loginRole === "ADMIN" ? "Acessar Painel do Dono" : "Visualizar Minhas Campanhas"}
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-white/10"></div>
            <span className="flex-shrink mx-3 text-[10px] uppercase tracking-wider text-[#a1a1a6]">
              ou conectar outra conta Ads
            </span>
            <div className="flex-grow border-t border-white/10"></div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleStartFacebookOAuth}
              className="w-full py-3 px-4 rounded-2xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold transition shadow-lg flex items-center justify-center gap-2.5"
            >
              <FacebookIcon className="w-4 h-4" />
              Conectar com Facebook (Meta Ads)
            </button>

            <button
              type="button"
              onClick={handleToggleSaveLogin}
              className={`w-full py-2.5 px-4 rounded-2xl text-xs font-semibold transition flex items-center justify-center gap-2 border ${
                savedLoginActive
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/20"
                  : "apple-pill-glass border-white/15 text-[#d1d1d6] hover:bg-white/10 hover:text-white"
              }`}
            >
              {savedLoginActive ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Login salvo neste navegador
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 text-[#a1a1a6]" />
                  Salvar login
                </>
              )}
            </button>
          </div>
        </div>

        {oauthPickerModal}
      </div>
    );
  }

  // -------------------------------------------------------------
  // PAINEL DE PERFORMANCE LIMPO (SEM FOTOS, FOCO 100% EM ADS)
  // -------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#070709] text-[#f5f5f7] flex flex-col font-sans selection:bg-white/20">
      {/* Luz Ambiente Sutil */}
      <div className="fixed top-0 left-1/3 w-[500px] h-[300px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none -z-10"></div>
      <div className="fixed bottom-10 right-1/3 w-[500px] h-[300px] bg-emerald-600/10 rounded-full blur-[140px] pointer-events-none -z-10"></div>

      {/* Floating Glass Island Header */}
      <header className="sticky top-4 z-40 px-6">
        <div className="max-w-6xl mx-auto apple-pill-glass rounded-full px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-lg">
                <Sparkles className="w-4 h-4 text-black" />
              </div>
              <span className="font-bold text-sm tracking-tight text-white">VisualizarTudo</span>
            </div>

            {user.role === "ADMIN" && (
              <div className="hidden sm:flex items-center gap-1 text-xs">
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className={`px-3 py-1 rounded-full transition ${
                    activeTab === "dashboard" ? "bg-white/15 text-white font-semibold" : "text-[#a1a1a6]"
                  }`}
                >
                  Métricas de Anúncios
                </button>
                <button
                  onClick={() => setActiveTab("clients")}
                  className={`px-3 py-1 rounded-full transition ${
                    activeTab === "clients" ? "bg-white/15 text-white font-semibold" : "text-[#a1a1a6]"
                  }`}
                >
                  Gerenciar Clientes
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleGenerateShareLink}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full apple-pill-glass border border-cyan-400/30 text-cyan-300 hover:bg-cyan-500/15 text-xs font-bold transition shadow-md"
              title="Gerar link de relatório somente leitura para enviar ao cliente final"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Link de Relatório</span>
              <span className="sm:hidden">Relatório</span>
            </button>

            <button
              type="button"
              onClick={handleStartFacebookOAuth}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold transition shadow-md"
              title="Conectar outra conta de anúncios via login do Facebook"
            >
              <FacebookIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Conectar com Facebook</span>
              <span className="sm:hidden">Facebook</span>
            </button>

            {user.role === "ADMIN" && (
              <>
                <button
                  onClick={() => setIsConnectModalOpen(true)}
                  className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full apple-pill-glass text-xs font-semibold text-emerald-400 hover:bg-white/10 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Conectar BM / Conta
                </button>
                <button
                  onClick={() => setIsClientModalOpen(true)}
                  className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full apple-pill-glass text-xs font-semibold hover:bg-white/10 transition"
                >
                  <UserPlus className="w-3.5 h-3.5 text-blue-400" />
                  Novo Cliente
                </button>
                <button
                  onClick={() => setIsCampModalOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-black text-xs font-bold hover:bg-neutral-200 transition shadow-md"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Nova Campanha</span>
                  <span className="md:hidden">Campanha</span>
                </button>
              </>
            )}

            <div className="flex items-center gap-2 pl-2 border-l border-white/15">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-white">{user.name}</p>
                <p className="text-[10px] text-[#a1a1a6]">{user.role === "ADMIN" ? "👑 Dono / Gestor" : "🏢 Empresa Cliente"}</p>
              </div>
              <button
                onClick={logout}
                title="Desconectar"
                className="p-2 text-[#a1a1a6] hover:text-white rounded-full hover:bg-white/10 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-8 space-y-8">
        {oauthBanner && (
          <div
            className={`rounded-2xl px-4 py-3.5 text-xs flex items-center justify-between gap-3 border ${
              oauthBanner.type === "success"
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-200"
                : "bg-amber-500/15 border-amber-500/30 text-amber-200"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {oauthBanner.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span>{oauthBanner.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setOauthBanner(null)}
              className="text-current opacity-70 hover:opacity-100 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {insightsError && (
          <div className="rounded-2xl px-4 py-3.5 text-xs flex items-center justify-between gap-3 border bg-rose-500/15 border-rose-500/30 text-rose-200">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                <strong>Erro ao sincronizar esta conta:</strong> {insightsError}
              </span>
            </div>
            <button
              type="button"
              onClick={handleStartFacebookOAuth}
              className="px-3 py-1 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold shrink-0"
            >
              Reconectar Facebook
            </button>
          </div>
        )}

        {activeTab === "dashboard" ? (
          <>
            {/* Top Info Bar */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-2">
              <div className="space-y-1">
                <span className="text-xs uppercase font-semibold tracking-widest text-[#a1a1a6]">
                  {user.role === "ADMIN" ? "Painel de Traqueamento do Dono" : "Relatório Oficial de Resultados"}
                </span>
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white flex items-center gap-3">
                  {user.role === "ADMIN" ? (
                    <div className="relative inline-block">
                      <select
                        value={selectedCompanyId}
                        onChange={(e) => setSelectedCompanyId(e.target.value)}
                        className="appearance-none bg-transparent text-white font-extrabold pr-8 cursor-pointer outline-none hover:text-blue-400 transition"
                      >
                        {companies.map((comp) => (
                          <option key={comp.id} value={comp.id} className="bg-[#161617] text-white">
                            {comp.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-5 h-5 text-[#a1a1a6] absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  ) : (
                    currentCompany.name
                  )}
                </h1>
                <p className="text-xs text-[#a1a1a6] flex flex-wrap items-center gap-2">
                  <span>
                    Conta Meta Ads: <code className="text-white font-mono">{currentCompany.adAccountId}</code>
                  </span>
                  {currentCompany.connectedVia === "oauth" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1877F2]/20 text-blue-300 text-[10px] font-semibold">
                      <FacebookIcon className="w-2.5 h-2.5" />
                      Facebook OAuth{currentCompany.connectedByName ? ` (${currentCompany.connectedByName})` : ""}
                    </span>
                  ) : currentCompany.hasCustomToken ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                      <Link2 className="w-2.5 h-2.5" />
                      Token Próprio
                    </span>
                  ) : (
                    <span>• Sincronizado ao vivo</span>
                  )}
                </p>
              </div>

              {/* Seletor de Período + Status de Traqueamento */}
              <div className="flex flex-col items-start md:items-end gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5 apple-pill-glass p-1 rounded-full text-[11px]">
                  {(
                    [
                      { id: "today", label: "Hoje" },
                      { id: "last_7d", label: "7 dias" },
                      { id: "last_30d", label: "30 dias" },
                      { id: "maximum", label: "Todo período" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setDatePreset(item.id)}
                      className={`px-3 py-1 rounded-full font-semibold transition ${
                        datePreset === item.id
                          ? "bg-white text-black shadow"
                          : "text-[#a1a1a6] hover:text-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => loadData(undefined, undefined, true)}
                    className="p-1.5 rounded-full text-[#a1a1a6] hover:text-white hover:bg-white/10 transition"
                    title="Forçar atualização na Meta API (cache automático de 3 min para proteger cotas)"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-blue-400" : ""}`} />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="px-3.5 py-1.5 rounded-full apple-pill-glass text-xs text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span className="font-bold">{activeCount}</span> Ativas
                  </div>
                  <div className="px-3.5 py-1.5 rounded-full apple-pill-glass text-xs text-cyan-300 flex items-center gap-2">
                    <MessageCircle className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="font-bold">{totalMessagesCount.toLocaleString("pt-BR")}</span> Mensagens
                    {msgCampCount > 0 ? <span className="text-[10px] opacity-75">({msgCampCount} camp.)</span> : null}
                  </div>
                  <div className="px-3.5 py-1.5 rounded-full apple-pill-glass text-xs text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="font-bold">{soldCount}</span> Vendeu
                  </div>
                </div>
              </div>
            </div>

            {/* DESTAQUE DE HOJE (MENSAGENS DO DIA AO VIVO) */}
            <div className="apple-liquid-glass rounded-[28px] p-5 border border-cyan-500/25 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-cyan-400" />
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider">
                    Resultados de Hoje (Ao Vivo)
                  </h2>
                </div>
                <span className="text-[11px] text-[#a1a1a6]">
                  Total de conversões por mensagem enviadas no dia de hoje
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-cyan-500/10 border border-cyan-500/25 p-4">
                  <p className="text-[10px] uppercase tracking-wider text-cyan-300 font-semibold">
                    Mensagens Hoje
                  </p>
                  <p className="text-2xl font-black text-cyan-300 mt-1">
                    {(todaySummary?.messages || 0).toLocaleString("pt-BR")}
                  </p>
                  <p className="text-[11px] text-[#a1a1a6] mt-1">
                    Custo/Msg:{" "}
                    <strong className="text-white">
                      {todaySummary?.costPerMessage
                        ? formatCurrencyDecimals(todaySummary.costPerMessage)
                        : "R$ 0,00"}
                    </strong>
                  </p>
                </div>

                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                  <p className="text-[10px] uppercase tracking-wider text-[#a1a1a6] font-semibold">
                    Gasto Hoje
                  </p>
                  <p className="text-2xl font-black text-white mt-1">
                    {formatCurrencyDecimals(todaySummary?.spend || 0)}
                  </p>
                  <p className="text-[11px] text-[#a1a1a6] mt-1">
                    CPM:{" "}
                    <strong className="text-white">
                      {formatCurrencyDecimals(todaySummary?.cpm || 0)}
                    </strong>
                  </p>
                </div>

                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                  <p className="text-[10px] uppercase tracking-wider text-[#a1a1a6] font-semibold">
                    Impressões Hoje
                  </p>
                  <p className="text-2xl font-black text-white mt-1">
                    {(todaySummary?.impressions || 0).toLocaleString("pt-BR")}
                  </p>
                  <p className="text-[11px] text-[#a1a1a6] mt-1">
                    Alcance:{" "}
                    <strong className="text-white">
                      {(todaySummary?.reach || 0).toLocaleString("pt-BR")}
                    </strong>
                  </p>
                </div>

                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                  <p className="text-[10px] uppercase tracking-wider text-[#a1a1a6] font-semibold">
                    Cliques Hoje
                  </p>
                  <p className="text-2xl font-black text-white mt-1">
                    {(todaySummary?.clicks || 0).toLocaleString("pt-BR")}
                  </p>
                  <p className="text-[11px] text-[#a1a1a6] mt-1">
                    CTR:{" "}
                    <strong className="text-amber-300">
                      {(todaySummary?.ctr || 0).toFixed(2)}%
                    </strong>
                  </p>
                </div>
              </div>
            </div>

            {/* 6 CARDS DE MÉTRICAS PRINCIPAIS (MENSAGENS, IMPRESSÕES, GASTO, CLIQUES, FATURAMENTO, ROAS) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Mensagens Iniciadas */}
              <div className="apple-liquid-glass rounded-[24px] p-6 space-y-3 border border-cyan-500/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-cyan-300 font-semibold">Mensagens Iniciadas</span>
                  <div className="w-8 h-8 rounded-full apple-pill-glass flex items-center justify-center">
                    <MessageCircle className="w-4 h-4 text-cyan-400" />
                  </div>
                </div>
                <div className="text-3xl font-black tracking-tight text-cyan-400">
                  {summary ? (summary.messages || 0).toLocaleString("pt-BR") : 0}
                </div>
                <p className="text-[11px] text-[#a1a1a6]">
                  Custo/Msg:{" "}
                  <span className="text-white font-semibold">
                    {summary?.costPerMessage ? formatCurrencyDecimals(summary.costPerMessage) : "R$ 0,00"}
                  </span>{" "}
                  • Taxa:{" "}
                  <span className="text-cyan-300 font-semibold">{summary?.messageRate || 0}%</span>
                </p>
              </div>

              {/* Impressões & Alcance */}
              <div className="apple-liquid-glass rounded-[24px] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#a1a1a6] font-semibold">Impressões & Alcance</span>
                  <div className="w-8 h-8 rounded-full apple-pill-glass flex items-center justify-center">
                    <Eye className="w-4 h-4 text-amber-400" />
                  </div>
                </div>
                <div className="text-3xl font-black tracking-tight text-white">
                  {summary ? (summary.impressions || 0).toLocaleString("pt-BR") : 0}
                </div>
                <p className="text-[11px] text-[#a1a1a6]">
                  Alcance:{" "}
                  <span className="text-white font-semibold">{(summary?.reach || 0).toLocaleString("pt-BR")}</span> • Freq:{" "}
                  <span className="text-white font-semibold">{(summary?.frequency || 0).toFixed(2)}x</span> • CTR:{" "}
                  <span className="text-amber-300 font-semibold">{(summary?.ctr || 0).toFixed(2)}%</span>
                </p>
              </div>

              {/* Investimento */}
              <div className="apple-liquid-glass rounded-[24px] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#a1a1a6] font-semibold">Gasto Total</span>
                  <div className="w-8 h-8 rounded-full apple-pill-glass flex items-center justify-center">
                    <DollarSign className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="text-3xl font-black tracking-tight text-white">
                  {summary ? formatCurrencyDecimals(summary.spend) : "R$ 0,00"}
                </div>
                <p className="text-[11px] text-[#a1a1a6]">
                  CPM: <span className="text-white font-semibold">{formatCurrencyDecimals(summary?.cpm || 0)}</span> • CPC:{" "}
                  <span className="text-white font-semibold">{formatCurrencyDecimals(summary?.cpc || 0)}</span>
                </p>
              </div>

              {/* Cliques, Engajamento e Leads */}
              <div className="apple-liquid-glass rounded-[24px] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#a1a1a6] font-semibold">Cliques & Engajamento</span>
                  <div className="w-8 h-8 rounded-full apple-pill-glass flex items-center justify-center">
                    <MousePointer className="w-4 h-4 text-purple-400" />
                  </div>
                </div>
                <div className="text-3xl font-black tracking-tight text-white">
                  {summary ? summary.clicks.toLocaleString("pt-BR") : 0}
                </div>
                <p className="text-[11px] text-[#a1a1a6]">
                  Link: <span className="text-white font-semibold">{(summary?.linkClicks || 0).toLocaleString("pt-BR")}</span> •{" "}
                  Engaj: <span className="text-purple-300 font-semibold">{(summary?.postEngagement || 0).toLocaleString("pt-BR")}</span> •{" "}
                  <span className="text-blue-300 font-bold">{summary?.leads || 0} leads</span>
                </p>
              </div>

              {/* Faturamento */}
              <div className="apple-liquid-glass rounded-[24px] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#a1a1a6] font-semibold">Faturamento Gerado</span>
                  <div className="w-8 h-8 rounded-full apple-pill-glass flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                  </div>
                </div>
                <div className="text-3xl font-black tracking-tight text-emerald-400">
                  {summary ? formatCurrency(summary.revenue) : "R$ 0"}
                </div>
                <p className="text-[11px] text-[#a1a1a6]">
                  Vendas: <span className="text-emerald-400 font-semibold">+{summary?.purchases || 0} compras</span>
                </p>
              </div>

              {/* ROAS */}
              <div className="apple-liquid-glass rounded-[24px] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#a1a1a6] font-semibold">ROAS (Retorno)</span>
                  <div className="w-8 h-8 rounded-full apple-pill-glass flex items-center justify-center">
                    <ArrowUpRight className="w-4 h-4 text-blue-400" />
                  </div>
                </div>
                <div className="text-3xl font-black tracking-tight text-blue-400">
                  {summary?.roas ? `${summary.roas}x` : "0.0x"}
                </div>
                <p className="text-[11px] text-[#a1a1a6]">
                  Retorno por R$ 1,00 gasto
                </p>
              </div>
            </div>

            {/* GRÁFICO DIÁRIO DE TRAQUEAMENTO */}
            <div className="apple-liquid-glass rounded-[28px] p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    {chartMode === "messages"
                      ? "Evolução Diária: Mensagens & Cliques"
                      : "Evolução do Investimento vs Faturamento"}
                  </h2>
                  <p className="text-xs text-[#a1a1a6]">
                    Acompanhamento dia a dia (limite seguro de 30 dias • cache 3 min para proteger suas cotas)
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1 apple-pill-glass p-1 rounded-full text-[11px]">
                    <button
                      type="button"
                      onClick={() => setChartMode("messages")}
                      className={`px-3 py-1 rounded-full font-semibold transition ${
                        chartMode === "messages" ? "bg-white text-black" : "text-[#a1a1a6] hover:text-white"
                      }`}
                    >
                      Mensagens & Cliques
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMode("revenue")}
                      className={`px-3 py-1 rounded-full font-semibold transition ${
                        chartMode === "revenue" ? "bg-white text-black" : "text-[#a1a1a6] hover:text-white"
                      }`}
                    >
                      Gasto vs Faturamento
                    </button>
                  </div>
                </div>
              </div>

              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="chartGreen" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="chartRose" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="chartCyan" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="chartPurple" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="date" stroke="#888" fontSize={11} tickLine={false} tickFormatter={(val) => val.slice(8, 10)} />
                    <YAxis stroke="#888" fontSize={11} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "rgba(15, 15, 20, 0.95)",
                        backdropFilter: "blur(20px)",
                        border: "1px solid rgba(255,255,255,0.15)",
                        borderRadius: "1rem",
                        fontSize: "0.8rem",
                      }}
                      formatter={(val: any, name: any) =>
                        chartMode === "revenue"
                          ? [formatCurrencyDecimals(Number(val)), name]
                          : [Number(val).toLocaleString("pt-BR"), name]
                      }
                    />
                    {chartMode === "messages" ? (
                      <>
                        <Area type="monotone" dataKey="messages" name="Mensagens" stroke="#22d3ee" strokeWidth={2.5} fillOpacity={1} fill="url(#chartCyan)" />
                        <Area type="monotone" dataKey="clicks" name="Cliques" stroke="#a855f7" strokeWidth={2} fillOpacity={1} fill="url(#chartPurple)" />
                      </>
                    ) : (
                      <>
                        <Area type="monotone" dataKey="revenue" name="Faturamento" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#chartGreen)" />
                        <Area type="monotone" dataKey="spend" name="Gasto" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#chartRose)" />
                      </>
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* TABELA DE TRAQUEAMENTO: TODAS AS CAMPANHAS */}
            <div className="apple-liquid-glass rounded-[28px] overflow-hidden">
              <div className="p-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-white">Traqueamento por Campanha</h2>
                  <p className="text-xs text-[#a1a1a6]">
                    Mensagens iniciadas, impressões, alcance, cliques, custo por mensagem e vendas (limite de até 100 campanhas)
                  </p>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-[#a1a1a6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Filtrar campanha..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="apple-input-glass rounded-full pl-9 pr-4 py-2 text-xs text-white placeholder-[#a1a1a6] outline-none transition w-full sm:w-60"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-white">
                  <thead className="bg-white/5 text-[11px] uppercase tracking-wider text-[#a1a1a6] border-b border-white/10">
                    <tr>
                      <th className="py-4 px-5 font-semibold">Campanha</th>
                      <th className="py-4 px-4 font-semibold">Status</th>
                      <th className="py-4 px-4 font-semibold text-center">Resultado</th>
                      <th className="py-4 px-4 font-semibold text-right">Mensagens</th>
                      <th className="py-4 px-4 font-semibold text-right">Impressões</th>
                      <th className="py-4 px-4 font-semibold text-right">Cliques</th>
                      <th className="py-4 px-4 font-semibold text-right">Investimento</th>
                      <th className="py-4 px-4 font-semibold text-right">Faturamento / ROAS</th>
                      {user.role === "ADMIN" && <th className="py-4 px-4 font-semibold text-right">Ação</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredCampaigns.map((camp) => (
                      <tr key={camp.id} className="hover:bg-white/[0.04] transition">
                        <td className="py-4 px-5 font-semibold text-white max-w-xs truncate">{camp.name}</td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold border ${
                            camp.status === "ACTIVE"
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                              : "bg-white/5 text-neutral-400 border-white/10"
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${camp.status === "ACTIVE" ? "bg-emerald-400" : "bg-neutral-500"}`}></span>
                            {camp.status === "ACTIVE" ? "Ativa" : "Pausada"}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center">
                          {camp.hasSales ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3" /> Vendeu ({camp.purchases})
                            </span>
                          ) : (camp.messages || 0) > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                              <MessageCircle className="w-3 h-3" /> {camp.messages} msg
                            </span>
                          ) : camp.leads > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                              <CheckCircle2 className="w-3 h-3" /> {camp.leads} leads
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/20">
                              <XCircle className="w-3 h-3" /> Sem conversão
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="font-bold text-cyan-400">
                            {(camp.messages || 0) > 0 ? camp.messages.toLocaleString("pt-BR") : "-"}
                          </div>
                          {(camp.costPerMessage || 0) > 0 && (
                            <div className="text-[10px] text-[#a1a1a6]">
                              {formatCurrencyDecimals(camp.costPerMessage)}/msg
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="font-medium text-white">
                            {(camp.impressions || 0).toLocaleString("pt-BR")}
                          </div>
                          <div className="text-[10px] text-[#a1a1a6]">
                            CTR {(camp.ctr || 0).toFixed(2)}%
                          </div>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="font-medium text-white">
                            {(camp.clicks || 0).toLocaleString("pt-BR")}
                          </div>
                          {camp.cpc > 0 && (
                            <div className="text-[10px] text-[#a1a1a6]">
                              CPC {formatCurrencyDecimals(camp.cpc)}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right font-medium text-white">
                          {formatCurrencyDecimals(camp.spend)}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="font-bold text-emerald-400">
                            {camp.revenue > 0 ? formatCurrencyDecimals(camp.revenue) : "-"}
                          </div>
                          {camp.roas > 0 && (
                            <div className="text-[10px] font-bold text-blue-400">{camp.roas}x ROAS</div>
                          )}
                        </td>
                        {user.role === "ADMIN" && (
                          <td className="py-4 px-4 text-right">
                            <button
                              onClick={() => handleDeleteCampaign(camp.id, camp.name)}
                              title="Remover"
                              className="p-1.5 text-[#a1a1a6] hover:text-rose-400 rounded-lg hover:bg-white/10 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          /* MÓDULO EXCLUSIVO DO DONO: CLIENTES */
          <div className="apple-liquid-glass rounded-[28px] p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">Perfis de Acesso dos Clientes</h2>
                <p className="text-xs text-[#a1a1a6]">Crie e gerencie os logins das empresas para que elas vejam apenas o traqueamento da sua respectiva conta</p>
              </div>
              <button
                onClick={() => setIsClientModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition"
              >
                <Plus className="w-4 h-4" /> Novo Acesso Cliente
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {clientsList.map((client, idx) => (
                <div key={idx} className="apple-pill-glass rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-white">{client.name}</span>
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-bold">Cliente Ativo</span>
                  </div>
                  <p className="text-xs text-[#a1a1a6]">E-mail de Login: <strong className="text-white">{client.email}</strong></p>
                  <p className="text-xs text-[#a1a1a6]">Conta Vinculada: <code className="text-white font-mono">{client.companyId}</code></p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* MODAL ADMIN: CONECTAR NOVA BM / CONTA */}
      {isConnectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xl">
          <div className="apple-liquid-glass rounded-[32px] p-6 w-full max-w-lg space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Conectar Conta de Anúncios / BM</h3>
                <p className="text-xs text-[#a1a1a6]">Conecte outra conta via login do Facebook ou manualmente</p>
              </div>
              <button onClick={() => setIsConnectModalOpen(false)} className="p-1.5 text-[#a1a1a6] hover:text-white rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Opção 1: Login OAuth com Facebook */}
            <div className="rounded-2xl p-4 bg-[#1877F2]/10 border border-[#1877F2]/30 space-y-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-white">Recomendado: Login direto com Facebook (OAuth)</p>
                <p className="text-[11px] text-[#a1a1a6]">
                  A outra pessoa faz login na conta Facebook dela e escolhe quais contas de anúncios conectar — sem precisar copiar token nem compartilhar BM.
                </p>
              </div>

              <button
                type="button"
                onClick={handleStartFacebookOAuth}
                className="w-full py-2.5 px-4 rounded-2xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold transition shadow-md flex items-center justify-center gap-2"
              >
                <FacebookIcon className="w-4 h-4" />
                Conectar com Facebook
              </button>

              {!oauthStatus.configured && (
                <div className="rounded-xl p-3 bg-amber-500/10 border border-amber-500/30 space-y-2 text-[11px] text-amber-200">
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    Falta configurar o App Meta no .env.local
                  </p>
                  <p className="text-amber-100/80">
                    Adicione <code className="font-mono text-white">META_APP_ID</code> e{" "}
                    <code className="font-mono text-white">META_APP_SECRET</code> no{" "}
                    <code className="font-mono text-white">.env.local</code> e cadastre esta URI em{" "}
                    <strong>Login do Facebook → URIs de redirecionamento OAuth válidos</strong>:
                  </p>
                  {oauthStatus.redirectUri && (
                    <div className="flex items-center justify-between gap-2 bg-black/40 rounded-lg px-2.5 py-1.5 border border-white/10">
                      <code className="font-mono text-[10px] text-white truncate">
                        {oauthStatus.redirectUri}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyRedirectUri}
                        className="text-xs text-blue-300 hover:text-white flex items-center gap-1 shrink-0"
                      >
                        {copiedRedirectUri ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedRedirectUri ? "Copiado" : "Copiar"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Contas conectadas manualmente / via OAuth */}
            {companies.some((c) => c.connectedVia === "oauth" || c.connectedVia === "manual") && (
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">
                  Contas conectadas nesta plataforma
                </p>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {companies
                    .filter((c) => c.connectedVia === "oauth" || c.connectedVia === "manual")
                    .map((acc) => (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{acc.name}</p>
                          <p className="text-[10px] text-[#a1a1a6] font-mono truncate">
                            {acc.adAccountId} • {acc.connectedVia === "oauth" ? `Facebook (${acc.connectedByName || "OAuth"})` : "Manual"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDisconnectAccount(acc.adAccountId, acc.name)}
                          title="Desconectar conta"
                          className="p-1.5 text-[#a1a1a6] hover:text-rose-400 rounded-lg hover:bg-white/10 transition shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-white/10"></div>
              <span className="flex-shrink mx-3 text-[10px] uppercase tracking-wider text-[#a1a1a6]">
                ou conectar manualmente por ID / Token
              </span>
              <div className="flex-grow border-t border-white/10"></div>
            </div>

            <form onSubmit={handleConnectAccount} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Nome de Identificação</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Loja Alpha (Cliente X)"
                  value={newAccountName}
                  onChange={(e) => setNewAccountName(e.target.value)}
                  className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">ID da Conta de Anúncios (act_XXXX)</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: 1778751136912169 ou act_1778751136912169"
                  value={newAccountId}
                  onChange={(e) => setNewAccountId(e.target.value)}
                  className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none font-mono"
                />
                <p className="text-[10px] text-[#a1a1a6]">O cliente encontra esse número no canto superior do Gerenciador de Anúncios.</p>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Token da BM do Cliente (Opcional)</label>
                <input
                  type="password"
                  placeholder="Deixe em branco se a conta já foi compartilhada com a sua agência"
                  value={newAccountToken}
                  onChange={(e) => setNewAccountToken(e.target.value)}
                  className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none placeholder-[#6e6e73]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setIsConnectModalOpen(false)} className="px-4 py-2 text-xs text-[#a1a1a6]">
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isConnecting}
                  className="px-6 py-2.5 rounded-2xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition"
                >
                  {isConnecting ? "Conectando..." : "Salvar e Conectar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {oauthPickerModal}

      {/* MODAL LINK DE RELATÓRIO COMPARTILHÁVEL (SOMENTE LEITURA) */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xl">
          <div className="apple-liquid-glass rounded-[32px] p-6 w-full max-w-lg space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shrink-0">
                  <Share2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Link de Relatório Somente Leitura</h3>
                  <p className="text-xs text-[#a1a1a6]">
                    Envie para o cliente final ver apenas o dashboard de{" "}
                    <strong className="text-white">{currentCompany?.name}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsShareModalOpen(false)}
                className="p-1.5 text-[#a1a1a6] hover:text-white rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {shareLoading ? (
              <div className="py-8 text-center space-y-3">
                <RefreshCw className="w-6 h-6 text-cyan-400 animate-spin mx-auto" />
                <p className="text-xs text-[#a1a1a6]">Gerando link seguro do relatório...</p>
              </div>
            ) : shareError ? (
              <div className="rounded-2xl p-4 bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{shareError}</span>
              </div>
            ) : shareUrl ? (
              <div className="space-y-4">
                <div className="rounded-2xl p-3.5 bg-white/[0.04] border border-white/10 space-y-2">
                  <p className="text-[10px] uppercase tracking-wider text-[#a1a1a6] font-semibold">
                    Link exclusivo do relatório (sem login e sem botões de edição)
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      onFocus={(e) => e.target.select()}
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-[11px] font-mono text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopyShareUrl}
                      className="px-4 py-2 rounded-xl bg-white text-black text-xs font-bold hover:bg-neutral-200 transition flex items-center gap-1.5 shrink-0"
                    >
                      {shareCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="py-2.5 px-4 rounded-2xl apple-pill-glass hover:bg-white/10 text-white text-xs font-semibold flex items-center justify-center gap-2 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Abrir Relatório
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Olá! Segue o link do relatório ao vivo de anúncios (${currentCompany?.name}): ${shareUrl}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="py-2.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold flex items-center justify-center gap-2 transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Enviar no WhatsApp
                  </a>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* MODAL ADMIN: CRIAR CAMPANHA */}
      {isCampModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xl">
          <div className="apple-liquid-glass rounded-[32px] p-6 w-full max-w-lg space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Criar Nova Campanha</h3>
                <p className="text-xs text-[#a1a1a6]">Adicionar campanha para {currentCompany.name}</p>
              </div>
              <button onClick={() => setIsCampModalOpen(false)} className="p-1.5 text-[#a1a1a6] hover:text-white rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Nome da Campanha</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: 🚀 [ESCALA] Promoção Exclusiva"
                  value={newCampName}
                  onChange={(e) => setNewCampName(e.target.value)}
                  className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Gasto / Investimento (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="1500.00"
                    value={newCampSpend}
                    onChange={(e) => setNewCampSpend(e.target.value)}
                    className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Faturamento Estimado (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="6200.00"
                    value={newCampRevenue}
                    onChange={(e) => setNewCampRevenue(e.target.value)}
                    className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Compras (Vendas)</label>
                  <input
                    type="number"
                    placeholder="45"
                    value={newCampPurchases}
                    onChange={(e) => setNewCampPurchases(e.target.value)}
                    className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Leads</label>
                  <input
                    type="number"
                    placeholder="120"
                    value={newCampLeads}
                    onChange={(e) => setNewCampLeads(e.target.value)}
                    className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button type="button" onClick={() => setIsCampModalOpen(false)} className="px-4 py-2 text-xs text-[#a1a1a6]">
                  Cancelar
                </button>
                <button type="submit" className="px-6 py-2.5 rounded-2xl bg-white text-black text-xs font-bold hover:bg-neutral-200">
                  Salvar Campanha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ADMIN: CRIAR PERFIL CLIENTE */}
      {isClientModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xl">
          <div className="apple-liquid-glass rounded-[32px] p-6 w-full max-w-lg space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Criar Login para Cliente</h3>
                <p className="text-xs text-[#a1a1a6]">A empresa só visualizará a conta de anúncios vinculada</p>
              </div>
              <button onClick={() => setIsClientModalOpen(false)} className="p-1.5 text-[#a1a1a6] hover:text-white rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Nome da Empresa / Contato</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Alívio Ativo - Diretoria"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">E-mail de Acesso</label>
                <input
                  type="email"
                  required
                  placeholder="cliente@empresa.com"
                  value={newClientEmail}
                  onChange={(e) => setNewClientEmail(e.target.value)}
                  className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Senha Provisória</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={newClientPassword}
                  onChange={(e) => setNewClientPassword(e.target.value)}
                  className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Vincular à Conta de Anúncios (BM)</label>
                <select
                  value={newClientCompany}
                  onChange={(e) => setNewClientCompany(e.target.value)}
                  className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none cursor-pointer"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#161617]">
                      {c.name} ({c.adAccountId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button type="button" onClick={() => setIsClientModalOpen(false)} className="px-4 py-2 text-xs text-[#a1a1a6]">
                  Cancelar
                </button>
                <button type="submit" className="px-6 py-2.5 rounded-2xl bg-white text-black text-xs font-bold hover:bg-neutral-200">
                  Criar Acesso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
