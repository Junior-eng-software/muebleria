"use client";

import { useAuth } from "../../../components/auth/session-provider";

export default function AdminPage() {
  const { session } = useAuth();

  return (
    <main className="space-y-4 p-6">
      <h1 className="text-2xl font-bold tracking-tight text-gray-900">
        Bienvenido al Panel
      </h1>
      <p className="text-gray-600">
        Has iniciado sesión como{" "}
        <span className="font-medium text-gray-900">{session?.email}</span>
      </p>
      <div className="mt-8 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <p className="text-gray-600">
          Usa el menú lateral para gestionar el catálogo y las configuraciones
          de la tienda.
        </p>
      </div>
    </main>
  );
}
