"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { UserProfile } from "@/types";

interface AuthContextType {
  user: UserProfile | null;
  login: (email: string, role: "ADMIN" | "CLIENT", companyId?: string, name?: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  login: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("visualizatudo_session");
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const login = (email: string, role: "ADMIN" | "CLIENT", companyId?: string, name?: string) => {
    const newUser: UserProfile = {
      id: `usr_${Date.now()}`,
      name: name || (role === "ADMIN" ? "Gestor de Tráfego (Agência)" : "Diretoria da Empresa"),
      email,
      role,
      companyId: role === "CLIENT" ? (companyId || "comp_1") : undefined,
      createdAt: new Date().toISOString(),
    };

    setUser(newUser);
    localStorage.setItem("visualizatudo_session", JSON.stringify(newUser));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("visualizatudo_session");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
