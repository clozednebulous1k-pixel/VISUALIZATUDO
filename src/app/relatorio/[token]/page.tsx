"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  DollarSign,
  Eye,
  MessageCircle,
  MousePointer,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
  XCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CampaignInsight, DailyInsight, MetricSummary } from "@/types";

interface PublicReportResponse {
  accountName: string;
  adAccountId: string;
  connectedByName?: string;
  datePreset: string;
  summary: MetricSummary;
  today: MetricSummary;
  daily: DailyInsight[];
  campaigns: (CampaignInsight & { hasSales?: boolean })[];
  error?: string;
}

function PublicReportContent() {
  const params = useParams<{ token: string }>();
  const token = typeof params?.token === "string" ? params.token : "";

  const [datePreset, setDatePreset] = useState<"today" | "last_7d" | "last_30d" | "maximum">("last_30d");
  const [chartMode, setChartMode] = useState<"messages" | "revenue">("messages");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<PublicReportResponse | null>(null);

  const loadReport = async (forceRefresh = false) => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const refreshParam = forceRefresh ? "&refresh=1" : "";
      const res = await fetch(
        `/api/meta/report?token=${encodeURIComponent(token)}&datePreset=${datePreset}${refreshParam}`
      );
      const data = await res.json();
      if (!res.ok || (data.error && !data.summary)) {
        setError(data.error || "Não foi possível carregar este relatório.");
        return;
      }
      if (data.error) {
        setError(data.error);
      }
      setReport(data);
    } catch {
      setError("Erro de conexão ao carregar o relatório.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [token, datePreset]);

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0,
    }).format(val);

  const formatCurrencyDecimals = (val: number) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(val);

  const summary = report?.summary;
  const today = report?.today;
  const campaigns = report?.campaigns || [];
  const dailyData = report?.daily || [];

  const activeCount = campaigns.filter((c) => c.status === "ACTIVE").length;
  const filteredCampaigns = campaigns.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#070709] text-[#f5f5f7] flex flex-col font-sans selection:bg-white/20">
      <div className="fixed top-0 left-1/3 w-[500px] h-[300px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none -z-10"></div>
      <div className="fixed bottom-10 right-1/3 w-[500px] h-[300px] bg-cyan-600/10 rounded-full blur-[140px] pointer-events-none -z-10"></div>

      {/* Cabeçalho Somente Leitura */}
      <header className="sticky top-4 z-40 px-6">
        <div className="max-w-6xl mx-auto apple-pill-glass rounded-full px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-lg shrink-0">
              <Sparkles className="w-4 h-4 text-black" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-sm tracking-tight text-white block truncate">
                VisualizarTudo
              </span>
              <span className="text-[10px] text-cyan-300 font-semibold block">
                Relatório Oficial • Somente Leitura
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 apple-pill-glass p-1 rounded-full text-[11px]">
            {(
              [
                { id: "today", label: "Hoje" },
                { id: "last_7d", label: "7d" },
                { id: "last_30d", label: "30d" },
                { id: "maximum", label: "Total" },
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
              onClick={() => loadReport(true)}
              className="p-1.5 rounded-full text-[#a1a1a6] hover:text-white hover:bg-white/10 transition"
              title="Atualizar métricas agora"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-blue-400" : ""}`} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-8 space-y-8">
        {error && (
          <div className="rounded-2xl px-4 py-3.5 text-xs flex items-center gap-2.5 border bg-rose-500/15 border-rose-500/30 text-rose-200">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!report && loading ? (
          <div className="py-24 text-center space-y-3">
            <RefreshCw className="w-7 h-7 text-cyan-400 animate-spin mx-auto" />
            <p className="text-xs text-[#a1a1a6]">Carregando relatório de desempenho...</p>
          </div>
        ) : report ? (
          <>
            {/* Título da Conta */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-1">
              <div className="space-y-1">
                <span className="text-xs uppercase font-semibold tracking-widest text-[#a1a1a6]">
                  Relatório de Performance Meta Ads
                </span>
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
                  {report.accountName}
                </h1>
                <p className="text-xs text-[#a1a1a6]">
                  Conta: <code className="text-white font-mono">{report.adAccountId}</code> •{" "}
                  <span className="text-emerald-300 font-semibold">{activeCount} campanhas ativas</span>
                </p>
              </div>
            </div>

            {/* DESTAQUE DO DIA (HOJE) */}
            <div className="apple-liquid-glass rounded-[28px] p-6 border border-cyan-500/25 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-cyan-400" />
                  <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                    Desempenho de Hoje (Ao Vivo)
                  </h2>
                </div>
                <span className="text-[11px] text-[#a1a1a6]">Conversões por mensagem no dia</span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-cyan-500/10 border border-cyan-500/25 p-4">
                  <p className="text-[10px] uppercase tracking-wider text-cyan-300 font-semibold">
                    Mensagens Hoje
                  </p>
                  <p className="text-2xl font-black text-cyan-300 mt-1">
                    {(today?.messages || 0).toLocaleString("pt-BR")}
                  </p>
                  <p className="text-[11px] text-[#a1a1a6] mt-1">
                    Custo/Msg:{" "}
                    <strong className="text-white">
                      {today?.costPerMessage ? formatCurrencyDecimals(today.costPerMessage) : "R$ 0,00"}
                    </strong>
                  </p>
                </div>

                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                  <p className="text-[10px] uppercase tracking-wider text-[#a1a1a6] font-semibold">
                    Investimento Hoje
                  </p>
                  <p className="text-2xl font-black text-white mt-1">
                    {formatCurrencyDecimals(today?.spend || 0)}
                  </p>
                  <p className="text-[11px] text-[#a1a1a6] mt-1">
                    CPM: <strong className="text-white">{formatCurrencyDecimals(today?.cpm || 0)}</strong>
                  </p>
                </div>

                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                  <p className="text-[10px] uppercase tracking-wider text-[#a1a1a6] font-semibold">
                    Impressões Hoje
                  </p>
                  <p className="text-2xl font-black text-white mt-1">
                    {(today?.impressions || 0).toLocaleString("pt-BR")}
                  </p>
                  <p className="text-[11px] text-[#a1a1a6] mt-1">
                    Alcance: <strong className="text-white">{(today?.reach || 0).toLocaleString("pt-BR")}</strong>
                  </p>
                </div>

                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                  <p className="text-[10px] uppercase tracking-wider text-[#a1a1a6] font-semibold">
                    Cliques Hoje
                  </p>
                  <p className="text-2xl font-black text-white mt-1">
                    {(today?.clicks || 0).toLocaleString("pt-BR")}
                  </p>
                  <p className="text-[11px] text-[#a1a1a6] mt-1">
                    CTR: <strong className="text-amber-300">{(today?.ctr || 0).toFixed(2)}%</strong>
                  </p>
                </div>
              </div>
            </div>

            {/* 6 CARDS DO PERÍODO SELECIONADO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="apple-liquid-glass rounded-[24px] p-6 space-y-3 border border-cyan-500/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-cyan-300 font-semibold">
                    Mensagens no Período
                  </span>
                  <div className="w-8 h-8 rounded-full apple-pill-glass flex items-center justify-center">
                    <MessageCircle className="w-4 h-4 text-cyan-400" />
                  </div>
                </div>
                <div className="text-3xl font-black tracking-tight text-cyan-400">
                  {(summary?.messages || 0).toLocaleString("pt-BR")}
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

              <div className="apple-liquid-glass rounded-[24px] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#a1a1a6] font-semibold">
                    Impressões & Alcance
                  </span>
                  <div className="w-8 h-8 rounded-full apple-pill-glass flex items-center justify-center">
                    <Eye className="w-4 h-4 text-amber-400" />
                  </div>
                </div>
                <div className="text-3xl font-black tracking-tight text-white">
                  {(summary?.impressions || 0).toLocaleString("pt-BR")}
                </div>
                <p className="text-[11px] text-[#a1a1a6]">
                  Alcance:{" "}
                  <span className="text-white font-semibold">{(summary?.reach || 0).toLocaleString("pt-BR")}</span> •
                  Freq: <span className="text-white font-semibold">{(summary?.frequency || 0).toFixed(2)}x</span>
                </p>
              </div>

              <div className="apple-liquid-glass rounded-[24px] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#a1a1a6] font-semibold">Gasto Total</span>
                  <div className="w-8 h-8 rounded-full apple-pill-glass flex items-center justify-center">
                    <DollarSign className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="text-3xl font-black tracking-tight text-white">
                  {formatCurrencyDecimals(summary?.spend || 0)}
                </div>
                <p className="text-[11px] text-[#a1a1a6]">
                  CPM: <span className="text-white font-semibold">{formatCurrencyDecimals(summary?.cpm || 0)}</span> •
                  CPC: <span className="text-white font-semibold">{formatCurrencyDecimals(summary?.cpc || 0)}</span>
                </p>
              </div>

              <div className="apple-liquid-glass rounded-[24px] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#a1a1a6] font-semibold">
                    Cliques & Engajamento
                  </span>
                  <div className="w-8 h-8 rounded-full apple-pill-glass flex items-center justify-center">
                    <MousePointer className="w-4 h-4 text-purple-400" />
                  </div>
                </div>
                <div className="text-3xl font-black tracking-tight text-white">
                  {(summary?.clicks || 0).toLocaleString("pt-BR")}
                </div>
                <p className="text-[11px] text-[#a1a1a6]">
                  No Link:{" "}
                  <span className="text-white font-semibold">{(summary?.linkClicks || 0).toLocaleString("pt-BR")}</span> •
                  CTR: <span className="text-amber-300 font-semibold">{(summary?.ctr || 0).toFixed(2)}%</span> •
                  Engaj: <span className="text-purple-300 font-semibold">{(summary?.postEngagement || 0).toLocaleString("pt-BR")}</span>
                </p>
              </div>

              <div className="apple-liquid-glass rounded-[24px] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-[#a1a1a6] font-semibold">
                    Faturamento & Leads
                  </span>
                  <div className="w-8 h-8 rounded-full apple-pill-glass flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                  </div>
                </div>
                <div className="text-3xl font-black tracking-tight text-emerald-400">
                  {formatCurrency(summary?.revenue || 0)}
                </div>
                <p className="text-[11px] text-[#a1a1a6]">
                  <span className="text-emerald-400 font-semibold">+{summary?.purchases || 0} compras</span> •{" "}
                  <span className="text-blue-300 font-semibold">{summary?.leads || 0} leads</span>
                </p>
              </div>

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
                  Retorno por R$ 1,00 gasto • Page Views:{" "}
                  <span className="text-white font-semibold">{(summary?.landingPageViews || 0).toLocaleString("pt-BR")}</span>
                </p>
              </div>
            </div>

            {/* GRÁFICO DIÁRIO */}
            <div className="apple-liquid-glass rounded-[28px] p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    {chartMode === "messages"
                      ? "Evolução Diária: Mensagens & Cliques"
                      : "Evolução Diária: Investimento vs Faturamento"}
                  </h2>
                  <p className="text-xs text-[#a1a1a6]">Acompanhamento dia a dia dos resultados</p>
                </div>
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

              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="pubGreen" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="pubRose" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="pubCyan" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="pubPurple" x1="0" y1="0" x2="0" y2="1">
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
                        <Area type="monotone" dataKey="messages" name="Mensagens" stroke="#22d3ee" strokeWidth={2.5} fillOpacity={1} fill="url(#pubCyan)" />
                        <Area type="monotone" dataKey="clicks" name="Cliques" stroke="#a855f7" strokeWidth={2} fillOpacity={1} fill="url(#pubPurple)" />
                      </>
                    ) : (
                      <>
                        <Area type="monotone" dataKey="revenue" name="Faturamento" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#pubGreen)" />
                        <Area type="monotone" dataKey="spend" name="Gasto" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#pubRose)" />
                      </>
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* TABELA DE CAMPANHAS (SOMENTE LEITURA) */}
            <div className="apple-liquid-glass rounded-[28px] overflow-hidden">
              <div className="p-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-white">Desempenho por Campanha</h2>
                  <p className="text-xs text-[#a1a1a6]">
                    Mensagens, custo por mensagem, impressões, cliques e retorno por campanha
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
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredCampaigns.map((camp) => (
                      <tr key={camp.id} className="hover:bg-white/[0.04] transition">
                        <td className="py-4 px-5 font-semibold text-white max-w-xs truncate">{camp.name}</td>
                        <td className="py-4 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold border ${
                              camp.status === "ACTIVE"
                                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                : "bg-white/5 text-neutral-400 border-white/10"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                camp.status === "ACTIVE" ? "bg-emerald-400" : "bg-neutral-500"
                              }`}
                            ></span>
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
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/5 text-neutral-400 border border-white/10">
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}

export default function PublicReportPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#070709] text-[#f5f5f7] flex items-center justify-center">
          <div className="text-center space-y-3">
            <RefreshCw className="w-7 h-7 text-cyan-400 animate-spin mx-auto" />
            <p className="text-xs text-[#a1a1a6]">Carregando relatório...</p>
          </div>
        </div>
      }
    >
      <PublicReportContent />
    </Suspense>
  );
}
