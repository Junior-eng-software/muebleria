"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "./session-provider";

export function AdminSessionGate({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated" || status === "forbidden") {
      router.replace("/admin/login");
    }
  }, [router, status]);

  if (status === "loading") {
    return (
      <main aria-live="polite" className="p-6">
        Comprobando sesión...
      </main>
    );
  }

  if (status !== "authenticated") {
    return null;
  }

  return <>{children}</>;
}
