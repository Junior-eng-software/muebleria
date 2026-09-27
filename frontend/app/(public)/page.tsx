"use client";

import { useEffect, useState } from "react";

import { getHealth } from "../../lib/api";

type ConnectionState = "checking" | "connected" | "unavailable";

export default function PublicHomePage() {
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("checking");
  const [healthStatus, setHealthStatus] = useState<string>();

  useEffect(() => {
    void getHealth()
      .then((response) => {
        setHealthStatus(response.status);
        setConnectionState("connected");
      })
      .catch(() => setConnectionState("unavailable"));
  }, []);

  const message =
    connectionState === "connected"
      ? "API conectada"
      : connectionState === "unavailable"
        ? "API no disponible"
        : "Comprobando conexión con la API...";

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <section aria-live="polite" className="text-center">
        <p>{message}</p>
        {healthStatus && <p>Estado: {healthStatus}</p>}
      </section>
    </main>
  );
}
