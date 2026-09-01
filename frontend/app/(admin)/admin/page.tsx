"use client";

import { useRouter } from "next/navigation";

import { useAuth } from "../../../components/auth/session-provider";

export default function AdminPage() {
  const { session, signOut } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await signOut();
    router.replace("/admin/login");
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <section className="space-y-4 text-center">
        <h1 className="text-xl font-semibold">Sesión administrativa activa</h1>
        {session?.email && <p>{session.email}</p>}
        <button type="button" onClick={handleLogout} className="rounded bg-black px-4 py-2 text-white">
          Cerrar sesión
        </button>
      </section>
    </main>
  );
}
