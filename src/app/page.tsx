"use client";

import { useState } from "react";
import GlassyDashboard from "@/components/ui/glassy-dashboard";
import { useAuth } from "@/context/AuthContext";
import { Sparkles, Building2 } from "lucide-react";

export default function Page() {
  const { user, login, logout } = useAuth();
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginRole, setLoginRole] = useState<"ADMIN" | "CLIENT">("ADMIN");
  const [loginCompanyId, setLoginCompanyId] = useState("act_1778751136912169");

  const companies = [
    { id: "act_1778751136912169", name: "Conta 01 - Alívio Ativo" },
    { id: "act_2252482918830875", name: "Alessandro Silva" },
  ];

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const email = loginEmail.trim() || (loginRole === "ADMIN" ? "gestor@agencia.com" : "cliente@empresa.com");
    login(email, loginRole, loginCompanyId);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#1c1410] text-[#fff6e9] flex items-center justify-center p-6 relative overflow-hidden font-sans">
        <div className="absolute inset-0 bg-gradient-to-br from-[#3b281f] via-[#1c1410] to-[#0c0806] opacity-90"></div>
        <div className="w-full max-w-md relative z-10 border border-[#f3ddca]/20 bg-[#2f2422]/70 backdrop-blur-2xl rounded-3xl p-8 space-y-6 shadow-2xl">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-full bg-[#f3ddca] text-[#231a16] mx-auto flex items-center justify-center shadow-lg font-bold">
              <Sparkles className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#fff6e9]">VisualizarTudo</h1>
            <p className="text-xs text-[#e5d5c7]/70">Hub de Inteligência Meta Ads & BMs</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="flex bg-[#231a16]/60 p-1 rounded-full border border-[#f3ddca]/20 text-xs">
              <button
                type="button"
                onClick={() => setLoginRole("ADMIN")}
                className={`flex-1 py-1.5 rounded-full font-medium transition ${
                  loginRole === "ADMIN" ? "bg-[#f3ddca] text-[#231a16]" : "text-[#e5d5c7]"
                }`}
              >
                Agência (Gestor)
              </button>
              <button
                type="button"
                onClick={() => setLoginRole("CLIENT")}
                className={`flex-1 py-1.5 rounded-full font-medium transition ${
                  loginRole === "CLIENT" ? "bg-[#f3ddca] text-[#231a16]" : "text-[#e5d5c7]"
                }`}
              >
                Empresa Cliente
              </button>
            </div>

            {loginRole === "CLIENT" && (
              <div className="space-y-1">
                <label className="text-[11px] uppercase tracking-wider text-[#e5d5c7]/80 font-medium">Sua Empresa / BM</label>
                <select
                  value={loginCompanyId}
                  onChange={(e) => setLoginCompanyId(e.target.value)}
                  className="w-full bg-[#231a16]/80 border border-[#f3ddca]/20 rounded-xl px-4 py-2.5 text-xs text-[#fff6e9] outline-none"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#231a16]">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-[#e5d5c7]/80 font-medium">E-mail</label>
              <input
                type="email"
                placeholder={loginRole === "ADMIN" ? "gestor@agencia.com" : "cliente@empresa.com"}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full bg-[#231a16]/80 border border-[#f3ddca]/20 rounded-xl px-4 py-2.5 text-xs text-[#fff6e9] outline-none placeholder-[#e5d5c7]/40"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider text-[#e5d5c7]/80 font-medium">Senha</label>
              <input
                type="password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full bg-[#231a16]/80 border border-[#f3ddca]/20 rounded-xl px-4 py-2.5 text-xs text-[#fff6e9] outline-none placeholder-[#e5d5c7]/40"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#f3ddca] text-[#231a16] text-xs font-bold hover:brightness-105 transition shadow-lg mt-2"
            >
              Entrar no Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      <div className="fixed top-4 right-6 z-50 flex items-center gap-2">
        <span className="text-xs bg-[#2f2422]/80 backdrop-blur border border-[#f3ddca]/20 text-[#fff6e9] px-3 py-1.5 rounded-full">
          {user.role === "ADMIN" ? "👑 Gestor Agência" : "🏢 Empresa Cliente"}
        </span>
        <button
          onClick={logout}
          className="text-xs bg-[#f3ddca] text-[#231a16] font-bold px-3 py-1.5 rounded-full hover:brightness-105 transition"
        >
          Sair
        </button>
      </div>

      <GlassyDashboard
        workspaceName={user.role === "ADMIN" ? "ALÍVIO ATIVO" : "MINHA EMPRESA"}
        panelFrost={16}
        initialTheme="dark"
      />
    </div>
  );
}
