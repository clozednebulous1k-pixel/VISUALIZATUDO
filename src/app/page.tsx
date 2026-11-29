"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { 
  TrendingUp, 
  ArrowUpRight, 
  Sparkles, 
  LogOut,
  ChevronDown,
  Layers,
  Calendar,
  Building,
  Target,
  BarChart3,
  Search,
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
  const { user, loginAsDemo, logout } = useAuth();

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
      name: "Aura Cosméticos Naturais",
      adAccountId: "act_5647382910",
      active: true,
      createdAt: "2026-02-10",
    },
    {
      id: "comp_3",
      name: "Nexus Financial Services",
      adAccountId: "act_9988776655",
      active: true,
      createdAt: "2026-03-01",
    },
  ]);

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("comp_1");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"overview" | "campaigns">("overview");

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<MetricSummary | null>(null);
  const [dailyData, setDailyData] = useState<DailyInsight[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignInsight[]>([]);
  const [isMock, setIsMock] = useState(true);

  useEffect(() => {
    if (user && user.role === "CLIENT" && user.companyId) {
      setSelectedCompanyId(user.companyId);
    }
  }, [user]);

  const currentCompany = companies.find((c) => c.id === selectedCompanyId) || companies[0];

  const fetchMetrics = async () => {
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
    fetchMetrics();
  }, [selectedCompanyId]);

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

  const filteredCampaigns = campaigns.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-black text-[#f5f5f7] flex flex-col font-sans selection:bg-neutral-800 selection:text-white">
      {/* Top Header com Blur translúcido característico da Apple */}
      <header className="apple-glass-nav sticky top-0 z-50 transition-all duration-300">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.3)]">
                <div className="w-3.5 h-3.5 rounded-full bg-black"></div>
              </div>
              <span className="font-semibold text-sm tracking-tight text-white">
                Intelligence Ads
              </span>
            </div>

            <nav className="hidden md:flex items-center gap-1 text-[13px]">
              <button
                onClick={() => setActiveTab("overview")}
                className={`px-3 py-1 rounded-full transition duration-200 ${
                  activeTab === "overview"
                    ? "text-white font-medium bg-white/10"
                    : "text-[#86868b] hover:text-white"
                }`}
              >
                Visão Geral
              </button>
              <button
                onClick={() => setActiveTab("campaigns")}
                className={`px-3 py-1 rounded-full transition duration-200 ${
                  activeTab === "campaigns"
                    ? "text-white font-medium bg-white/10"
                    : "text-[#86868b] hover:text-white"
                }`}
              >
                Campanhas
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {/* Seletor Estilo Segmented Control da Apple */}
            <div className="flex items-center bg-[#1d1d1f] p-0.5 rounded-full border border-white/10 text-xs">
              <button
                onClick={() => loginAsDemo("ADMIN")}
                className={`px-3 py-1 rounded-full text-[11px] font-medium transition duration-200 ${
                  user?.role === "ADMIN" ? "apple-pill-active" : "apple-pill-inactive"
                }`}
              >
                Agência
              </button>
              <button
                onClick={() => loginAsDemo("CLIENT", "comp_1")}
                className={`px-3 py-1 rounded-full text-[11px] font-medium transition duration-200 ${
                  user?.role === "CLIENT" ? "apple-pill-active" : "apple-pill-inactive"
                }`}
              >
                Empresa
              </button>
            </div>

            <div className="flex items-center gap-2 pl-2">
              <button
                onClick={logout}
                title="Sair"
                className="p-1.5 text-[#86868b] hover:text-white rounded-full hover:bg-white/5 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Conteúdo Central */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-10 space-y-10">
        {/* Apple Style Hero Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-2">
          <div className="space-y-1.5">
            <span className="text-xs uppercase font-medium tracking-widest text-[#86868b]">
              {user?.role === "ADMIN" ? "Painel de Controle Unificado" : "Relatório da Empresa"}
            </span>
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-white flex items-center gap-3">
              {user?.role === "ADMIN" ? (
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
            <p className="text-sm text-[#86868b] max-w-xl">
              Dados sincronizados em tempo real com a Meta Marketing API. Período: últimos 7 dias.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3.5 py-1.5 rounded-full bg-[#161617] border border-white/10 text-xs text-[#86868b] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              BM Ativa
            </div>
          </div>
        </div>

        {/* Apple Style Bento Grid de Métricas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card Principal: Faturamento com Gradiente de Alta Fidelidade */}
          <div className="apple-card rounded-3xl p-7 relative overflow-hidden md:col-span-2 flex flex-col justify-between min-h-[220px]">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-xs uppercase tracking-wider text-[#86868b] font-medium">
                  Faturamento de Vendas
                </span>
                <p className="text-xs text-[#86868b]">Retorno direto gerado por anúncios</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
            </div>

            <div className="my-4">
              <div className="text-4xl md:text-5xl font-semibold tracking-tight text-white">
                {summary ? formatCurrency(summary.revenue) : "R$ 0"}
              </div>
              <p className="text-xs text-[#86868b] mt-1.5">
                <span className="text-emerald-400 font-medium">+{summary?.purchases || 0} pedidos confirmados</span> via pixel da Meta
              </p>
            </div>

            <div className="pt-4 border-t border-white/5 flex items-center justify-between text-xs text-[#86868b]">
              <span>ROAS Médio do Período</span>
              <span className="text-white font-medium">{summary?.roas ? `${summary.roas}x` : "0.0x"}</span>
            </div>
          </div>

          {/* Card Investimento */}
          <div className="apple-card rounded-3xl p-7 flex flex-col justify-between min-h-[220px]">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#86868b] font-medium">
                Investimento
              </span>
              <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-white" />
              </div>
            </div>

            <div className="my-4">
              <div className="text-3xl md:text-4xl font-semibold tracking-tight text-white">
                {summary ? formatCurrency(summary.spend) : "R$ 0"}
              </div>
              <p className="text-xs text-[#86868b] mt-1.5">
                CPM médio: <span className="text-white">{formatCurrencyDecimals(summary?.cpm || 0)}</span>
              </p>
            </div>

            <div className="pt-4 border-t border-white/5 flex items-center justify-between text-xs text-[#86868b]">
              <span>Cliques no Link</span>
              <span className="text-white font-medium">{summary?.clicks.toLocaleString("pt-BR")}</span>
            </div>
          </div>
        </div>

        {/* Métricas Secundárias / Pílulas da Apple */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="apple-card rounded-2xl p-4 space-y-1">
            <span className="text-[11px] uppercase tracking-wider text-[#86868b]">ROAS Geral</span>
            <div className="text-xl font-semibold text-[#2997ff]">
              {summary?.roas ? `${summary.roas}x` : "0.0x"}
            </div>
            <p className="text-[11px] text-[#86868b]">Retorno / Gasto</p>
          </div>

          <div className="apple-card rounded-2xl p-4 space-y-1">
            <span className="text-[11px] uppercase tracking-wider text-[#86868b]">Taxa de Clique (CTR)</span>
            <div className="text-xl font-semibold text-white">
              {summary?.ctr}%
            </div>
            <p className="text-[11px] text-[#86868b]">Engajamento médio</p>
          </div>

          <div className="apple-card rounded-2xl p-4 space-y-1">
            <span className="text-[11px] uppercase tracking-wider text-[#86868b]">Custo por Clique (CPC)</span>
            <div className="text-xl font-semibold text-white">
              {formatCurrencyDecimals(summary?.cpc || 0)}
            </div>
            <p className="text-[11px] text-[#86868b]">Custo por visitante</p>
          </div>

          <div className="apple-card rounded-2xl p-4 space-y-1">
            <span className="text-[11px] uppercase tracking-wider text-[#86868b]">Impressões</span>
            <div className="text-xl font-semibold text-white">
              {summary ? (summary.impressions / 1000).toFixed(1) + "k" : "0"}
            </div>
            <p className="text-[11px] text-[#86868b]">Alcance total da marca</p>
          </div>
        </div>

        {/* Gráfico Estilo Apple Health / Apple Finance */}
        <div className="apple-card rounded-3xl p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-white">
                Performance Diária
              </h2>
              <p className="text-xs text-[#86868b] mt-0.5">
                Curva de faturamento gerado versus capital investido
              </p>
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

          <div className="h-64 w-full">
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
                <XAxis 
                  dataKey="date" 
                  stroke="#555" 
                  fontSize={11} 
                  tickLine={false}
                  tickFormatter={(val) => {
                    const parts = val.split("-");
                    return `${parts[2]}/${parts[1]}`;
                  }}
                />
                <YAxis stroke="#555" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(22, 22, 26, 0.9)",
                    backdropFilter: "blur(16px)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "1rem",
                    fontSize: "0.8rem",
                    boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
                  }}
                  formatter={(value: any) => formatCurrencyDecimals(Number(value))}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Faturamento"
                  stroke="#ffffff"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#appleWhite)"
                />
                <Area
                  type="monotone"
                  dataKey="spend"
                  name="Investimento"
                  stroke="#f43f5e"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#appleRose)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Tabela Minimalista de Campanhas */}
        <div className="apple-card rounded-3xl overflow-hidden">
          <div className="p-6 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-white">
                Campanhas Ativas
              </h2>
              <p className="text-xs text-[#86868b] mt-0.5">
                Detalhamento individual de cada conjunto e criativo
              </p>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#86868b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar campanha..."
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
                  <th className="py-3.5 px-6 font-medium">Nome da Campanha</th>
                  <th className="py-3.5 px-6 font-medium">Status</th>
                  <th className="py-3.5 px-6 font-medium text-right">Investimento</th>
                  <th className="py-3.5 px-6 font-medium text-right">Faturamento</th>
                  <th className="py-3.5 px-6 font-medium text-right">ROAS</th>
                  <th className="py-3.5 px-6 font-medium text-right">Vendas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredCampaigns.map((camp) => (
                  <tr key={camp.id} className="hover:bg-white/[0.02] transition">
                    <td className="py-4 px-6 font-medium text-white max-w-sm truncate">
                      {camp.name}
                    </td>
                    <td className="py-4 px-6">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-white/10 text-white border border-white/10">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                        {camp.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right font-medium text-white">
                      {formatCurrencyDecimals(camp.spend)}
                    </td>
                    <td className="py-4 px-6 text-right font-medium text-white">
                      {formatCurrencyDecimals(camp.revenue)}
                    </td>
                    <td className="py-4 px-6 text-right font-semibold text-[#2997ff]">
                      {camp.roas ? `${camp.roas}x` : "-"}
                    </td>
                    <td className="py-4 px-6 text-right text-[#86868b]">
                      {camp.purchases > 0 ? camp.purchases : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Footer Minimalista */}
      <footer className="border-t border-white/5 py-8 text-center text-xs text-[#86868b]">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Plataforma de Gestão de Anúncios. Todos os direitos reservados.</p>
          <div className="flex items-center gap-4">
            <span className="hover:text-white transition cursor-pointer">Privacidade</span>
            <span>•</span>
            <span className="hover:text-white transition cursor-pointer">Termos</span>
            <span>•</span>
            <span className="hover:text-white transition cursor-pointer">Segurança</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
