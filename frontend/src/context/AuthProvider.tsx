import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { authApi, getToken, setToken } from "../lib/api";
import type { LoginInput, RegisterInput, User } from "../types";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    authApi
      .me()
      .then((res) => setUser(res.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(input: LoginInput) {
    const res = await authApi.login(input);
    setToken(res.token);
    setUser(res.user);
  }

  async function register(input: RegisterInput) {
    const res = await authApi.register(input);
    setToken(res.token);
    setUser(res.user);
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
