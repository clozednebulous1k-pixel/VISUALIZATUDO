"use client";

import { useState, useEffect } from "react";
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
  UserPlus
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

  // Metrics States
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<MetricSummary | null>(null);
  const [dailyData, setDailyData] = useState<DailyInsight[]>([]);
  const [campaigns, setCampaigns] = useState<(CampaignInsight & { hasSales?: boolean })[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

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

  useEffect(() => {
    if (user && user.role === "CLIENT" && user.companyId) {
      setSelectedCompanyId(user.companyId);
    }
  }, [user]);

  const currentCompany = companies.find((c) => c.id === selectedCompanyId) || companies[0];

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [insightsRes, campsRes, clientsRes] = await Promise.all([
        fetch(`/api/meta/insights?adAccountId=${currentCompany.adAccountId}`),
        fetch(`/api/meta/campaigns?adAccountId=${currentCompany.adAccountId}`),
        fetch(`/api/admin/clients`),
      ]);

      const [insightsData, campsData, clientsData] = await Promise.all([
        insightsRes.json(),
        campsRes.json(),
        clientsRes.json(),
      ]);

      setSummary(insightsData.summary);
      setDailyData(insightsData.daily || []);
      setCampaigns(campsData || []);
      if (clientsData.clients) setClientsList(clientsData.clients);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCompanyId, user]);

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

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const email = loginEmail.trim() || (loginRole === "ADMIN" ? "dono@sistema.com" : "cliente@empresa.com");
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
  const notSoldCount = campaigns.length - soldCount;

  const filteredCampaigns = campaigns.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
        </div>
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

          <div className="flex items-center gap-3">
            {user.role === "ADMIN" && (
              <>
                <button
                  onClick={() => setIsClientModalOpen(true)}
                  className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full apple-pill-glass text-xs font-semibold hover:bg-white/10 transition"
                >
                  <UserPlus className="w-3.5 h-3.5 text-blue-400" />
                  Novo Cliente
                </button>
                <button
                  onClick={() => setIsCampModalOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-black text-xs font-bold hover:bg-neutral-200 transition shadow-md"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nova Campanha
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
                <p className="text-xs text-[#a1a1a6]">
                  Conta Meta Ads: <code className="text-white font-mono">{currentCompany.adAccountId}</code> • Sincronizado ao vivo
                </p>
              </div>

              {/* Status de Traqueamento (Ativas / Vendeu / Não Vendeu) */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="px-3.5 py-1.5 rounded-full apple-pill-glass text-xs text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="font-bold">{activeCount}</span> Ativas
                </div>
                <div className="px-3.5 py-1.5 rounded-full apple-pill-glass text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="font-bold">{soldCount}</span> Vendeu
                </div>
                <div className="px-3.5 py-1.5 rounded-full apple-pill-glass text-xs text-rose-300 flex items-center gap-2">
                  <XCircle className="w-3.5 h-3.5 text-rose-400" />
                  <span className="font-bold">{notSoldCount}</span> Não Vendeu
                </div>
                <button
                  onClick={loadData}
                  className="p-2 rounded-full apple-pill-glass text-[#a1a1a6] hover:text-white transition"
                  title="Atualizar dados da BM"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-blue-400" : ""}`} />
                </button>
              </div>
            </div>

            {/* 4 CARDS DE TRAQUEAMENTO PURO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  CPM: <span className="text-white font-semibold">{formatCurrencyDecimals(summary?.cpm || 0)}</span>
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

              {/* Cliques e Leads */}
              <div className="apple-liquid-glass rounded-[24px] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#a1a1a6] font-semibold">Leads & Cliques</span>
                  <div className="w-8 h-8 rounded-full apple-pill-glass flex items-center justify-center">
                    <MousePointer className="w-4 h-4 text-purple-400" />
                  </div>
                </div>
                <div className="text-3xl font-black tracking-tight text-white">
                  {summary ? summary.clicks.toLocaleString("pt-BR") : 0}
                </div>
                <p className="text-[11px] text-[#a1a1a6]">
                  <span className="text-blue-300 font-bold">{summary?.leads || 0} leads</span> • CPC: <span className="text-white font-semibold">{formatCurrencyDecimals(summary?.cpc || 0)}</span>
                </p>
              </div>
            </div>

            {/* GRÁFICO DIÁRIO DE TRAQUEAMENTO */}
            <div className="apple-liquid-glass rounded-[28px] p-7 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">Evolução do Investimento vs Faturamento</h2>
                  <p className="text-xs text-[#a1a1a6]">Acompanhamento dia a dia da conta de anúncios</p>
                </div>
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                    <span className="text-white">Faturamento</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#f43f5e]"></span>
                    <span className="text-[#a1a1a6]">Gasto</span>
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
                      formatter={(val: any) => formatCurrencyDecimals(Number(val))}
                    />
                    <Area type="monotone" dataKey="revenue" name="Faturamento" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#chartGreen)" />
                    <Area type="monotone" dataKey="spend" name="Gasto" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#chartRose)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* TABELA DE TRAQUEAMENTO: TODAS AS CAMPANHAS */}
            <div className="apple-liquid-glass rounded-[28px] overflow-hidden">
              <div className="p-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-white">Traqueamento por Campanha</h2>
                  <p className="text-xs text-[#a1a1a6]">Status em tempo real: se converteu compras, leads gerados e custo por resultado</p>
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
                      <th className="py-4 px-6 font-semibold">Campanha</th>
                      <th className="py-4 px-6 font-semibold">Status</th>
                      <th className="py-4 px-6 font-semibold text-center">Converteu Vendas?</th>
                      <th className="py-4 px-6 font-semibold text-right">Investimento</th>
                      <th className="py-4 px-6 font-semibold text-right">Faturamento</th>
                      <th className="py-4 px-6 font-semibold text-right">ROAS</th>
                      <th className="py-4 px-6 font-semibold text-right">Leads / Compras</th>
                      {user.role === "ADMIN" && <th className="py-4 px-6 font-semibold text-right">Ação</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredCampaigns.map((camp) => (
                      <tr key={camp.id} className="hover:bg-white/[0.04] transition">
                        <td className="py-4 px-6 font-semibold text-white max-w-xs truncate">{camp.name}</td>
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold border ${
                            camp.status === "ACTIVE"
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                              : "bg-white/5 text-neutral-400 border-white/10"
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${camp.status === "ACTIVE" ? "bg-emerald-400" : "bg-neutral-500"}`}></span>
                            {camp.status === "ACTIVE" ? "Ativa" : "Pausada"}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          {camp.hasSales ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3" /> Vendeu
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/20">
                              <XCircle className="w-3 h-3" /> Não Vendeu
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-right font-medium text-white">{formatCurrencyDecimals(camp.spend)}</td>
                        <td className="py-4 px-6 text-right font-bold text-emerald-400">{formatCurrencyDecimals(camp.revenue)}</td>
                        <td className="py-4 px-6 text-right font-black text-blue-400">{camp.roas ? `${camp.roas}x` : "-"}</td>
                        <td className="py-4 px-6 text-right text-white">
                          {camp.purchases > 0 ? `${camp.purchases} compras` : camp.leads > 0 ? `${camp.leads} leads` : "-"}
                        </td>
                        {user.role === "ADMIN" && (
                          <td className="py-4 px-6 text-right">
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
