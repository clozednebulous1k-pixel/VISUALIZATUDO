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
  X,
  Layers,
  Sparkles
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

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginRole, setLoginRole] = useState<"ADMIN" | "CLIENT">("ADMIN");
  const [loginCompanyId, setLoginCompanyId] = useState("comp_1");

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("comp_1");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<MetricSummary | null>(null);
  const [dailyData, setDailyData] = useState<DailyInsight[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignInsight[]>([]);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newCampName, setNewCampName] = useState("");
  const [newCampSpend, setNewCampSpend] = useState("");
  const [newCampRevenue, setNewCampRevenue] = useState("");
  const [newCampPurchases, setNewCampPurchases] = useState("");
  const [newCampObjective, setNewCampObjective] = useState("OUTCOME_SALES");
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      const res = await fetch(
        `/api/meta/insights?adAccountId=${currentCompany.adAccountId}&since=2026-11-23&until=2026-11-29`
      );
      const data = await res.json();
      setSummary(data.summary);
      setDailyData(data.daily || []);
      setCampaigns(data.campaigns || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCompanyId, user]);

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
  // TELA DE LOGIN ESTILO APPLE VISIONOS LIQUID GLASS
  // -------------------------------------------------------------
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
        {/* Glows de Fundo Ambiente */}
        <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px] pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/3 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none"></div>

        <div className="w-full max-w-md apple-liquid-glass rounded-[32px] p-8 space-y-6 relative z-10">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-full apple-pill-glass mx-auto flex items-center justify-center shadow-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">VisualizarTudo</h1>
            <p className="text-xs text-[#a1a1a6]">Hub de Inteligência & Performance Meta Ads</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="flex apple-pill-glass p-1 rounded-full text-xs">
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
                <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">
                  Sua Empresa
                </label>
                <select
                  value={loginCompanyId}
                  onChange={(e) => setLoginCompanyId(e.target.value)}
                  className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none cursor-pointer transition"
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
                placeholder={loginRole === "ADMIN" ? "gestor@agencia.com" : "cliente@empresa.com"}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white placeholder-[#6e6e73] outline-none transition"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Senha</label>
              <input
                type="password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white placeholder-[#6e6e73] outline-none transition"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-white text-black text-xs font-semibold hover:bg-neutral-200 transition shadow-[0_4px_20px_rgba(255,255,255,0.3)] mt-2"
            >
              Entrar na Plataforma
            </button>
          </form>

          <div className="text-center">
            <span className="text-[11px] text-[#6e6e73]">Acesso criptografado e sincronizado com a Meta API</span>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // DASHBOARD PRINCIPAL COM LIQUID GLASS
  // -------------------------------------------------------------
  const filteredCampaigns = campaigns.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col font-sans relative selection:bg-white/20">
      {/* Luzes Ambientais de Fundo */}
      <div className="fixed top-0 left-1/4 w-[600px] h-[400px] bg-blue-500/10 rounded-full blur-[140px] pointer-events-none -z-10"></div>
      <div className="fixed bottom-10 right-1/4 w-[600px] h-[400px] bg-indigo-500/10 rounded-full blur-[140px] pointer-events-none -z-10"></div>

      {/* Header Estilo Floating Glass Island da Apple */}
      <header className="sticky top-4 z-40 px-6">
        <div className="max-w-6xl mx-auto apple-pill-glass rounded-full px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-[0_0_15px_rgba(255,255,255,0.4)]">
                <Sparkles className="w-4 h-4 text-black" />
              </div>
              <span className="font-semibold text-sm tracking-tight text-white">VisualizarTudo</span>
            </div>

            <span className="hidden sm:inline-block text-xs px-3 py-1 rounded-full bg-white/10 text-white font-medium">
              {user.role === "ADMIN" ? "Visão Agência" : currentCompany.name}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {user.role === "ADMIN" && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-neutral-200 transition shadow-[0_2px_12px_rgba(255,255,255,0.3)]"
              >
                <Plus className="w-3.5 h-3.5" />
                Nova Campanha
              </button>
            )}

            <div className="flex items-center gap-2 pl-2 border-l border-white/15">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-medium text-white">{user.name}</p>
                <p className="text-[10px] text-[#a1a1a6]">{user.email}</p>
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
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-10 space-y-8">
        {/* Cabeçalho da Empresa */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-2">
          <div className="space-y-1">
            <span className="text-xs uppercase font-medium tracking-widest text-[#a1a1a6]">
              {user.role === "ADMIN" ? "Visão Geral Multi-Empresa" : "Performance dos Anúncios"}
            </span>
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-white flex items-center gap-3">
              {user.role === "ADMIN" ? (
                <div className="relative inline-block">
                  <select
                    value={selectedCompanyId}
                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                    className="appearance-none bg-transparent text-white font-semibold pr-8 cursor-pointer outline-none hover:text-blue-400 transition"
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
              Conta: <code className="text-white font-mono">{currentCompany.adAccountId}</code> • Sincronizado via Meta Marketing API
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-4 py-1.5 rounded-full apple-pill-glass text-xs text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              {campaigns.filter((c) => c.status === "ACTIVE").length} Campanhas Ativas
            </div>
          </div>
        </div>

        {/* Bento Grid Liquid Glass */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="apple-liquid-glass rounded-[28px] p-7 flex flex-col justify-between min-h-[220px] md:col-span-2">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#a1a1a6] font-medium">Faturamento Gerado</span>
              <div className="w-10 h-10 rounded-full apple-pill-glass flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
            <div className="my-3">
              <div className="text-4xl md:text-5xl font-semibold tracking-tight text-white">
                {summary ? formatCurrency(summary.revenue) : "R$ 0"}
              </div>
              <p className="text-xs text-[#a1a1a6] mt-1.5">
                <span className="text-emerald-400 font-medium">+{summary?.purchases || 0} compras</span> confirmadas na loja
              </p>
            </div>
            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#a1a1a6]">
              <span>ROAS Médio</span>
              <span className="text-white font-semibold text-sm">{summary?.roas ? `${summary.roas}x` : "0.0x"}</span>
            </div>
          </div>

          <div className="apple-liquid-glass rounded-[28px] p-7 flex flex-col justify-between min-h-[220px]">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#a1a1a6] font-medium">Investimento</span>
              <div className="w-10 h-10 rounded-full apple-pill-glass flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="my-3">
              <div className="text-3xl md:text-4xl font-semibold tracking-tight text-white">
                {summary ? formatCurrency(summary.spend) : "R$ 0"}
              </div>
              <p className="text-xs text-[#a1a1a6] mt-1.5">
                CPM médio: <span className="text-white font-medium">{formatCurrencyDecimals(summary?.cpm || 0)}</span>
              </p>
            </div>
            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#a1a1a6]">
              <span>Cliques Totais</span>
              <span className="text-white font-semibold text-sm">{summary?.clicks.toLocaleString("pt-BR")}</span>
            </div>
          </div>
        </div>

        {/* Gráfico Liquid Glass */}
        <div className="apple-liquid-glass rounded-[28px] p-7 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white tracking-tight">Curva de Faturamento vs Investimento</h2>
              <p className="text-xs text-[#a1a1a6]">Progressão diária gerada pelos anúncios da BM</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-white"></span>
                <span className="text-white">Faturamento</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f43f5e]"></span>
                <span className="text-[#a1a1a6]">Investimento</span>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="appleWhite" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="appleRose" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="date" stroke="#888" fontSize={11} tickLine={false} tickFormatter={(val) => val.slice(8, 10)} />
                <YAxis stroke="#888" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(20, 20, 25, 0.9)",
                    backdropFilter: "blur(20px)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: "1rem",
                    fontSize: "0.8rem",
                    boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
                  }}
                  formatter={(val: any) => formatCurrencyDecimals(Number(val))}
                />
                <Area type="monotone" dataKey="revenue" name="Faturamento" stroke="#ffffff" strokeWidth={2.5} fillOpacity={1} fill="url(#appleWhite)" />
                <Area type="monotone" dataKey="spend" name="Investimento" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#appleRose)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tabela de Campanhas */}
        <div className="apple-liquid-glass rounded-[28px] overflow-hidden">
          <div className="p-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-white">Todas as Campanhas da Conta</h2>
              <p className="text-xs text-[#a1a1a6] mt-0.5">Gerencie status, orçamento e métricas de cada anúncio</p>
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
                  <th className="py-4 px-6 font-medium">Nome</th>
                  <th className="py-4 px-6 font-medium">Status</th>
                  <th className="py-4 px-6 font-medium text-right">Gasto</th>
                  <th className="py-4 px-6 font-medium text-right">Faturamento</th>
                  <th className="py-4 px-6 font-medium text-right">ROAS</th>
                  <th className="py-4 px-6 font-medium text-right">Vendas</th>
                  {user.role === "ADMIN" && <th className="py-4 px-6 font-medium text-right">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredCampaigns.map((camp) => (
                  <tr key={camp.id} className="hover:bg-white/[0.04] transition">
                    <td className="py-4 px-6 font-medium text-white max-w-xs truncate">{camp.name}</td>
                    <td className="py-4 px-6">
                      <button
                        onClick={() => user.role === "ADMIN" && handleToggleStatus(camp)}
                        title={user.role === "ADMIN" ? "Clique para pausar/ativar" : undefined}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-medium border transition ${
                          camp.status === "ACTIVE"
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25"
                            : "bg-white/5 text-neutral-400 border-white/10 hover:bg-white/10"
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${camp.status === "ACTIVE" ? "bg-emerald-400" : "bg-neutral-500"}`}></span>
                        {camp.status === "ACTIVE" ? "Ativa" : "Pausada"}
                      </button>
                    </td>
                    <td className="py-4 px-6 text-right font-medium text-white">{formatCurrencyDecimals(camp.spend)}</td>
                    <td className="py-4 px-6 text-right font-medium text-white">{formatCurrencyDecimals(camp.revenue)}</td>
                    <td className="py-4 px-6 text-right font-bold text-blue-400">{camp.roas ? `${camp.roas}x` : "-"}</td>
                    <td className="py-4 px-6 text-right text-[#a1a1a6]">{camp.purchases > 0 ? camp.purchases : "-"}</td>
                    {user.role === "ADMIN" && (
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => handleDeleteCampaign(camp.id, camp.name)}
                          title="Excluir Campanha"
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
      </main>

      {/* Modal Liquid Glass */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xl">
          <div className="apple-liquid-glass rounded-[32px] p-6 w-full max-w-lg space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">Criar Nova Campanha</h3>
                <p className="text-xs text-[#a1a1a6]">Adicione uma nova campanha à conta {currentCompany.name}</p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 text-[#a1a1a6] hover:text-white rounded-full hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Nome da Campanha</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: 🚀 [CONVERSÃO] Liquidação de Verão"
                  value={newCampName}
                  onChange={(e) => setNewCampName(e.target.value)}
                  className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white placeholder-[#6e6e73] outline-none transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Investimento (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="1200.00"
                    value={newCampSpend}
                    onChange={(e) => setNewCampSpend(e.target.value)}
                    className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white placeholder-[#6e6e73] outline-none transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Faturamento Estimado (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="4800.00"
                    value={newCampRevenue}
                    onChange={(e) => setNewCampRevenue(e.target.value)}
                    className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white placeholder-[#6e6e73] outline-none transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Vendas (Compras)</label>
                  <input
                    type="number"
                    placeholder="35"
                    value={newCampPurchases}
                    onChange={(e) => setNewCampPurchases(e.target.value)}
                    className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white placeholder-[#6e6e73] outline-none transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] uppercase tracking-wider text-[#a1a1a6] font-medium">Objetivo</label>
                  <select
                    value={newCampObjective}
                    onChange={(e) => setNewCampObjective(e.target.value)}
                    className="w-full apple-input-glass rounded-2xl px-4 py-2.5 text-xs text-white outline-none cursor-pointer transition"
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
                  className="px-4 py-2 rounded-xl text-xs text-[#a1a1a6] hover:text-white transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-2xl bg-white text-black text-xs font-semibold hover:bg-neutral-200 transition shadow-[0_4px_16px_rgba(255,255,255,0.3)]"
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
