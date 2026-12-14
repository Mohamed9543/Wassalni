import React, { createContext, useContext, useEffect, useState } from "react";
import { getToken, setToken as persistToken, clearToken } from "@/services/authStorage";
import { fetchMe, loginAccount, registerAccount, googleAuth, AuthUser, setUnauthorizedHandler } from "@/services/api";

type AuthStatus = "loading" | "signedOut" | "signedIn";

type AuthContextValue = {
  status: AuthStatus;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (name: string, email: string, password: string) => Promise<AuthUser>;
  loginWithGoogle: (idToken: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    getToken().then(async (token) => {
      if (!token) {
        setStatus("signedOut");
        return;
      }
      try {
        const me = await fetchMe();
        setUser(me);
        setStatus("signedIn");
      } catch {
        await clearToken();
        setStatus("signedOut");
      }
    });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setStatus("signedOut");
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  async function login(email: string, password: string) {
    const { token, user: loggedInUser } = await loginAccount({ email, password });
    await persistToken(token);
    setUser(loggedInUser);
    setStatus("signedIn");
    return loggedInUser;
  }

  async function register(name: string, email: string, password: string) {
    const { token, user: newUser } = await registerAccount({ name, email, password });
    await persistToken(token);
    setUser(newUser);
    setStatus("signedIn");
    return newUser;
  }

  async function loginWithGoogle(idToken: string) {
    const { token, user: googleUser } = await googleAuth(idToken);
    await persistToken(token);
    setUser(googleUser);
    setStatus("signedIn");
    return googleUser;
  }

  async function logout() {
    await clearToken();
    setUser(null);
    setStatus("signedOut");
  }

  async function refreshUser() {
    if (status !== "signedIn") return;
    try {
      const me = await fetchMe();
      setUser(me);
    } catch {
      // keep last known user on transient failure
    }
  }

  return (
    <AuthContext.Provider value={{ status, user, login, register, loginWithGoogle, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
