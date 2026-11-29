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
  Play,
  Pause,
  Lock,
  Building,
  UserCheck,
  CheckCircle2,
  X,
  ExternalLink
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

  // Empresas cadastradas na agência
  const [companies] = useState<Company[]>([
    {
      id: "comp_1",
      name: "Alpha Studio & E-commerce",
      adAccountId: "act_1029384756",
      active: true,
      createdAt: "2026-01-15",
    },
    {
      id: "comp_2",
      name: "Aura Cosméticos & Beleza",
      adAccountId: "act_5647382910",
      active: true,
      createdAt: "2026-02-10",
    },
    {
      id: "comp_3",
      name: "Nexus Serviços Financeiros",
      adAccountId: "act_9988776655",
      active: true,
      createdAt: "2026-03-01",
    },
  ]);

  // Estados de Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginRole, setLoginRole] = useState<"ADMIN" | "CLIENT">("ADMIN");
  const [loginCompanyId, setLoginCompanyId] = useState("comp_1");

  // Estados da Aplicação
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("comp_1");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<MetricSummary | null>(null);
  const [dailyData, setDailyData] = useState<DailyInsight[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignInsight[]>([]);
  const [isMock, setIsMock] = useState(true);

  // Modal de Criação de Campanha
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newCampName, setNewCampName] = useState("");
  const [newCampSpend, setNewCampSpend] = useState("");
  const [newCampRevenue, setNewCampRevenue] = useState("");
  const [newCampPurchases, setNewCampPurchases] = useState("");
  const [newCampObjective, setNewCampObjective] = useState("OUTCOME_SALES");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Se for empresa cliente, fixa a conta da empresa
  useEffect(() => {
    if (user && user.role === "CLIENT" && user.companyId) {
      setSelectedCompanyId(user.companyId);
    }
  }, [user]);

  const currentCompany = companies.find((c) => c.id === selectedCompanyId) || companies[0];

  // Carrega métricas e campanhas
  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/meta/insights?adAccountId=${currentCompany.adAccountId}&since=2026-11-23&until=2026-11-29`
      );
      const data = await res.json();
      setSummary(data.summary);
      setDailyData(data.daily || []);
      setCampaigns(data.campaigns || []);
      setIsMock(data.isMock);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCompanyId, user]);

  // Excluir Campanha
  const handleDeleteCampaign = async (id: string, name: string) => {
    if (!confirm(`Deseja realmente remover a campanha "${name}"?`)) return;
    try {
      await fetch(
        `/api/meta/campaigns?id=${id}&adAccountId=${currentCompany.adAccountId}`,
        { method: "DELETE" }
      );
      await loadData();
    } catch (e) {
      console.error(e);
    }
  };

  // Alternar Status da Campanha (Ativa / Pausada)
  const handleToggleStatus = async (camp: CampaignInsight) => {
    const nextStatus = camp.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
    try {
      await fetch(`/api/meta/campaigns`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: camp.id,
          adAccountId: currentCompany.adAccountId,
          status: nextStatus,
        }),
      });
      await loadData();
    } catch (e) {
      console.error(e);
    }
  };

  // Criar Nova Campanha
  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampName) return;

    setIsSubmitting(true);
    try {
      await fetch("/api/meta/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adAccountId: currentCompany.adAccountId,
          name: newCampName,
          objective: newCampObjective,
          spend: Number(newCampSpend) || 0,
          revenue: Number(newCampRevenue) || 0,
          purchases: Number(newCampPurchases) || 0,
          status: "ACTIVE",
        }),
      });

      setNewCampName("");
      setNewCampSpend("");
      setNewCampRevenue("");
      setNewCampPurchases("");
      setIsCreateModalOpen(false);
      await loadData();
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const email = loginEmail.trim() || (loginRole === "ADMIN" ? "gestor@agencia.com" : "diretoria@empresa.com");
    login(email, loginRole, loginCompanyId);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const formatCurrencyDecimals = (val: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(val);
  };

  // -------------------------------------------------------------
  // TELA DE LOGIN ESTILO APPLE GLASS
  // -------------------------------------------------------------
  if (!user) {
    return (
      <div className="min-h-screen bg-black text-[#f5f5f7] flex items-center justify-center p-6 selection:bg-neutral-800">
        <div className="w-full max-w-md apple-card rounded-3xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-white mx-auto flex items-center justify-center shadow-[0_0_25px_rgba(255,255,255,0.35)]">
              <div className="w-6 h-6 rounded-full bg-black"></div>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">VisualizarTudo</h1>
            <p className="text-xs text-[#86868b]">Acesse o Hub de Inteligência da sua BM Meta Ads</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {/* Seletor de Tipo de Acesso */}
            <div className="flex bg-[#161617] p-1 rounded-full border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setLoginRole("ADMIN")}
                className={`flex-1 py-1.5 rounded-full text-xs font-medium transition ${
                  loginRole === "ADMIN" ? "apple-pill-active" : "apple-pill-inactive"
                }`}
              >
                Agência (Gestor)
              </button>
              <button
                type="button"
                onClick={() => setLoginRole("CLIENT")}
                className={`flex-1 py-1.5 rounded-full text-xs font-medium transition ${
                  loginRole === "CLIENT" ? "apple-pill-active" : "apple-pill-inactive"
                }`}
              >
                Empresa Cliente
              </button>
            </div>

            {loginRole === "CLIENT" && (
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium">
                  Selecione sua Empresa
                </label>
                <select
                  value={loginCompanyId}
                  onChange={(e) => setLoginCompanyId(e.target.value)}
                  className="w-full bg-[#161617] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-white/30 transition"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#161617]">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium">E-mail</label>
              <input
                type="email"
                placeholder={loginRole === "ADMIN" ? "gestor@agencia.com" : "cliente@empresa.com"}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full bg-[#161617] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-[#86868b] outline-none focus:border-white/30 transition"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium">Senha</label>
              <input
                type="password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full bg-[#161617] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-[#86868b] outline-none focus:border-white/30 transition"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-white text-black text-xs font-semibold hover:bg-neutral-200 transition shadow-[0_4px_14px_rgba(255,255,255,0.2)] mt-2"
            >
              Entrar na Plataforma
            </button>
          </form>

          <div className="text-center">
            <span className="text-[11px] text-[#86868b]">Acesso seguro protegido via Firebase Auth & Meta Graph API</span>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // DASHBOARD PRINCIPAL
  // -------------------------------------------------------------
  const filteredCampaigns = campaigns.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-black text-[#f5f5f7] flex flex-col font-sans selection:bg-neutral-800">
      {/* Top Header */}
      <header className="apple-glass-nav sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.3)]">
                <div className="w-3.5 h-3.5 rounded-full bg-black"></div>
              </div>
              <span className="font-semibold text-sm tracking-tight text-white">VisualizarTudo</span>
            </div>

            <span className="hidden sm:inline-block text-xs px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[#86868b]">
              {user.role === "ADMIN" ? "Visão Agência" : currentCompany.name}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Botão de Criação de Campanha (Admin) */}
            {user.role === "ADMIN" && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-neutral-200 transition shadow-[0_2px_10px_rgba(255,255,255,0.2)]"
              >
                <Plus className="w-3.5 h-3.5" />
                Nova Campanha
              </button>
            )}

            <div className="flex items-center gap-2 pl-2 border-l border-white/10">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-medium text-white">{user.name}</p>
                <p className="text-[10px] text-[#86868b]">{user.email}</p>
              </div>
              <button
                onClick={logout}
                title="Desconectar"
                className="p-1.5 text-[#86868b] hover:text-rose-400 rounded-full hover:bg-white/5 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Conteúdo Central */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-10 space-y-10">
        {/* Cabeçalho da Empresa */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-2">
          <div className="space-y-1.5">
            <span className="text-xs uppercase font-medium tracking-widest text-[#86868b]">
              {user.role === "ADMIN" ? "Gerenciamento Unificado de BMs" : "Dashboard de Performance"}
            </span>
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-white flex items-center gap-3">
              {user.role === "ADMIN" ? (
                <div className="relative inline-block">
                  <select
                    value={selectedCompanyId}
                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                    className="appearance-none bg-transparent text-white font-semibold pr-8 cursor-pointer outline-none hover:text-[#2997ff] transition"
                  >
                    {companies.map((comp) => (
                      <option key={comp.id} value={comp.id} className="bg-[#161617] text-white">
                        {comp.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#86868b] absolute right-1 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              ) : (
                currentCompany.name
              )}
            </h1>
            <p className="text-sm text-[#86868b]">
              Conta: <code className="text-white font-mono text-xs">{currentCompany.adAccountId}</code> • Sincronizado via Meta API
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-3 py-1 rounded-full bg-[#161617] border border-white/10 text-xs text-[#86868b] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              {campaigns.filter((c) => c.status === "ACTIVE").length} Ativas
            </div>
          </div>
        </div>

        {/* Bento Grid Principal */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="apple-card rounded-3xl p-7 flex flex-col justify-between min-h-[200px] md:col-span-2">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#86868b] font-medium">Faturamento Gerado</span>
              <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
            </div>
            <div className="my-3">
              <div className="text-4xl md:text-5xl font-semibold tracking-tight text-white">
                {summary ? formatCurrency(summary.revenue) : "R$ 0"}
              </div>
              <p className="text-xs text-[#86868b] mt-1.5">
                <span className="text-emerald-400 font-medium">+{summary?.purchases || 0} compras</span> computadas
              </p>
            </div>
            <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs text-[#86868b]">
              <span>ROAS Médio</span>
              <span className="text-white font-medium">{summary?.roas ? `${summary.roas}x` : "0.0x"}</span>
            </div>
          </div>

          <div className="apple-card rounded-3xl p-7 flex flex-col justify-between min-h-[200px]">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#86868b] font-medium">Investimento</span>
              <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-white" />
              </div>
            </div>
            <div className="my-3">
              <div className="text-3xl md:text-4xl font-semibold tracking-tight text-white">
                {summary ? formatCurrency(summary.spend) : "R$ 0"}
              </div>
              <p className="text-xs text-[#86868b] mt-1.5">
                CPM: <span className="text-white">{formatCurrencyDecimals(summary?.cpm || 0)}</span>
              </p>
            </div>
            <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs text-[#86868b]">
              <span>Cliques Totais</span>
              <span className="text-white font-medium">{summary?.clicks.toLocaleString("pt-BR")}</span>
            </div>
          </div>
        </div>

        {/* Gráfico */}
        <div className="apple-card rounded-3xl p-7 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white tracking-tight">Curva de Faturamento vs Investimento</h2>
              <p className="text-xs text-[#86868b]">Progressão diária gerada pelos anúncios</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-white"></span>
                <span className="text-[#86868b]">Faturamento</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f43f5e]"></span>
                <span className="text-[#86868b]">Investimento</span>
              </div>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="appleWhite" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="appleRose" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" stroke="#555" fontSize={11} tickLine={false} tickFormatter={(val) => val.slice(8, 10)} />
                <YAxis stroke="#555" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(22, 22, 26, 0.9)",
                    backdropFilter: "blur(16px)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "1rem",
                    fontSize: "0.8rem",
                  }}
                  formatter={(val: any) => formatCurrencyDecimals(Number(val))}
                />
                <Area type="monotone" dataKey="revenue" name="Faturamento" stroke="#ffffff" strokeWidth={2} fillOpacity={1} fill="url(#appleWhite)" />
                <Area type="monotone" dataKey="spend" name="Investimento" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#appleRose)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tabela de Campanhas com Controles Reais (Criar / Pausar / Excluir) */}
        <div className="apple-card rounded-3xl overflow-hidden">
          <div className="p-6 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-white">Todas as Campanhas da Conta</h2>
              <p className="text-xs text-[#86868b] mt-0.5">Gerencie status, orçamento e métricas de cada anúncio</p>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#86868b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Filtrar campanha..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-[#1d1d1f] border border-white/10 rounded-full pl-8 pr-4 py-1.5 text-xs text-white placeholder-[#86868b] outline-none focus:border-white/30 transition w-full sm:w-56"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#d1d1d6]">
              <thead className="bg-[#141416]/50 text-[11px] uppercase tracking-wider text-[#86868b] border-b border-white/5">
                <tr>
                  <th className="py-3.5 px-6 font-medium">Nome</th>
                  <th className="py-3.5 px-6 font-medium">Status</th>
                  <th className="py-3.5 px-6 font-medium text-right">Gasto</th>
                  <th className="py-3.5 px-6 font-medium text-right">Faturamento</th>
                  <th className="py-3.5 px-6 font-medium text-right">ROAS</th>
                  <th className="py-3.5 px-6 font-medium text-right">Vendas</th>
                  {user.role === "ADMIN" && <th className="py-3.5 px-6 font-medium text-right">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredCampaigns.map((camp) => (
                  <tr key={camp.id} className="hover:bg-white/[0.02] transition">
                    <td className="py-4 px-6 font-medium text-white max-w-xs truncate">{camp.name}</td>
                    <td className="py-4 px-6">
                      <button
                        onClick={() => user.role === "ADMIN" && handleToggleStatus(camp)}
                        title={user.role === "ADMIN" ? "Clique para pausar/ativar" : undefined}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-medium border transition ${
                          camp.status === "ACTIVE"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
                            : "bg-neutral-800 text-neutral-400 border-neutral-700 hover:bg-neutral-700"
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${camp.status === "ACTIVE" ? "bg-emerald-400" : "bg-neutral-500"}`}></span>
                        {camp.status === "ACTIVE" ? "Ativa" : "Pausada"}
                      </button>
                    </td>
                    <td className="py-4 px-6 text-right font-medium text-white">{formatCurrencyDecimals(camp.spend)}</td>
                    <td className="py-4 px-6 text-right font-medium text-white">{formatCurrencyDecimals(camp.revenue)}</td>
                    <td className="py-4 px-6 text-right font-semibold text-[#2997ff]">{camp.roas ? `${camp.roas}x` : "-"}</td>
                    <td className="py-4 px-6 text-right text-[#86868b]">{camp.purchases > 0 ? camp.purchases : "-"}</td>
                    {user.role === "ADMIN" && (
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => handleDeleteCampaign(camp.id, camp.name)}
                          title="Excluir Campanha"
                          className="p-1.5 text-[#86868b] hover:text-rose-400 rounded-lg hover:bg-white/5 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* MODAL APPLE STYLE PARA CRIAR CAMPANHA */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
          <div className="apple-card rounded-3xl p-6 w-full max-w-lg space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">Criar Nova Campanha</h3>
                <p className="text-xs text-[#86868b]">Adicione uma nova campanha à conta {currentCompany.name}</p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 text-[#86868b] hover:text-white rounded-full hover:bg-white/10 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium">Nome da Campanha</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: 🚀 [CONVERSÃO] Liquidação de Aniversário"
                  value={newCampName}
                  onChange={(e) => setNewCampName(e.target.value)}
                  className="w-full bg-[#161617] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-[#86868b] outline-none focus:border-white/30 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium">Investimento (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="1200.00"
                    value={newCampSpend}
                    onChange={(e) => setNewCampSpend(e.target.value)}
                    className="w-full bg-[#161617] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-[#86868b] outline-none focus:border-white/30 transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium">Faturamento Estimado (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="4800.00"
                    value={newCampRevenue}
                    onChange={(e) => setNewCampRevenue(e.target.value)}
                    className="w-full bg-[#161617] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-[#86868b] outline-none focus:border-white/30 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium">Vendas (Compras)</label>
                  <input
                    type="number"
                    placeholder="35"
                    value={newCampPurchases}
                    onChange={(e) => setNewCampPurchases(e.target.value)}
                    className="w-full bg-[#161617] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-[#86868b] outline-none focus:border-white/30 transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider text-[#86868b] font-medium">Objetivo</label>
                  <select
                    value={newCampObjective}
                    onChange={(e) => setNewCampObjective(e.target.value)}
                    className="w-full bg-[#161617] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-white/30 transition"
                  >
                    <option value="OUTCOME_SALES" className="bg-[#161617]">Vendas (Conversão)</option>
                    <option value="OUTCOME_LEADS" className="bg-[#161617]">Geração de Leads</option>
                    <option value="OUTCOME_TRAFFIC" className="bg-[#161617]">Tráfego / Cliques</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs text-[#86868b] hover:text-white transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-white text-black text-xs font-semibold hover:bg-neutral-200 transition"
                >
                  {isSubmitting ? "Criando..." : "Publicar Campanha"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
