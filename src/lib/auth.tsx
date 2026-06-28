import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "./firebase";
import { CURRENT_CITIZEN } from "../data/mock";

interface AuthState {
  user: User | null;
  loading: boolean;
  /** Display name to attribute reports to (real user, or the demo persona). */
  reporterName: string;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    // Complete any redirect-based sign-in that's coming back.
    getRedirectResult(auth).catch((e) => console.warn("[CivicPulse] redirect result", e));
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  const signIn = async () => {
    if (!auth) return;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      // Popups are often blocked/closed on deployed sites — fall back to a full-page redirect.
      const code = (e as { code?: string })?.code ?? "";
      if (
        code.includes("popup") ||
        code.includes("cancelled") ||
        code.includes("blocked") ||
        code.includes("operation-not-supported")
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (e2) {
          console.warn("[CivicPulse] redirect sign-in failed", e2);
        }
      }
      console.warn("[CivicPulse] sign-in failed", e);
    }
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      reporterName: user?.displayName ?? CURRENT_CITIZEN.name,
      signIn,
      logout,
    }),
    [user, loading]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
