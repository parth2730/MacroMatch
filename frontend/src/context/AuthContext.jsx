import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "../api/api";

const AuthContext = createContext(null);

export function displayName(user) {
  if (!user) return "there";
  return user.name || (user.email ? user.email.split("@")[0] : "there");
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api.get("/auth/me");
      setUser(data.user);
      return data.user;
    } catch (err) {
      if (err.status === 401) {
        setUser(null);
        return null;
      }
      throw err;
    }
  }, []);

  useEffect(() => {
    refreshUser()
      .catch((err) => console.warn("Could not check session.", err))
      .finally(() => setLoading(false));
  }, [refreshUser]);

  async function login(email, password) {
    await api.post("/auth/login", { email, password });
    await refreshUser();
  }

  async function signup(name, email, password) {
    await api.post("/auth/signup", { name, email, password });
  }

  async function logout() {
    try {
      await api.post("/auth/logout");
    } catch (err) {
      console.warn("Logout request failed.", err);
    }
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}