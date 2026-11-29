"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { UserProfile } from "@/types";

interface AuthContextType {
  user: UserProfile | null;
  loginAsDemo: (role: "ADMIN" | "CLIENT", companyId?: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loginAsDemo: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("crm_auth_user");
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    } else {
      // Padrão: Admin logado para teste inicial
      const defaultUser: UserProfile = {
        id: "usr_admin_1",
        name: "Gestor de Tráfego (Agência)",
        email: "gestor@agencia.com",
        role: "ADMIN",
        createdAt: new Date().toISOString(),
      };
      setUser(defaultUser);
      localStorage.setItem("crm_auth_user", JSON.stringify(defaultUser));
    }
  }, []);

  const loginAsDemo = (role: "ADMIN" | "CLIENT", companyId?: string) => {
    const newUser: UserProfile =
      role === "ADMIN"
        ? {
            id: "usr_admin_1",
            name: "Gestor de Tráfego (Agência)",
            email: "gestor@agencia.com",
            role: "ADMIN",
            createdAt: new Date().toISOString(),
          }
        : {
            id: "usr_client_1",
            name: "Empresa Cliente (E-commerce X)",
            email: "diretoria@clientex.com.br",
            role: "CLIENT",
            companyId: companyId || "comp_1",
            createdAt: new Date().toISOString(),
          };

    setUser(newUser);
    localStorage.setItem("crm_auth_user", JSON.stringify(newUser));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("crm_auth_user");
  };

  return (
    <AuthContext.Provider value={{ user, loginAsDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
