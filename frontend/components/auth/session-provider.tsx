"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  ApiError,
  getCurrentSession,
  logout as logoutRequest,
  type Session,
} from "../../lib/api";

type SessionStatus =
  "loading" | "authenticated" | "unauthenticated" | "forbidden";

type AuthContextValue = {
  session?: Session;
  status: SessionStatus;
  refresh: () => Promise<Session | undefined>;
  signOut: () => Promise<void>;
  setAuthenticatedSession: (session: Session) => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [session, setSession] = useState<Session>();
  const [status, setStatus] = useState<SessionStatus>("loading");

  async function refresh(): Promise<Session | undefined> {
    try {
      const currentSession = await getCurrentSession();
      setSession(currentSession);
      setStatus("authenticated");
      return currentSession;
    } catch (error) {
      setSession(undefined);
      setStatus(
        error instanceof ApiError && error.status === 403
          ? "forbidden"
          : "unauthenticated",
      );
      return undefined;
    }
  }

  async function signOut(): Promise<void> {
    try {
      await logoutRequest();
    } finally {
      setSession(undefined);
      setStatus("unauthenticated");
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const value = useMemo(
    () => ({
      session,
      status,
      refresh,
      signOut,
      setAuthenticatedSession: (authenticatedSession: Session) => {
        setSession(authenticatedSession);
        setStatus("authenticated");
      },
    }),
    [session, status],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return value;
}
