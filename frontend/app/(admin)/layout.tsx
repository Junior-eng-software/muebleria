import type { ReactNode } from "react";

import { AdminSessionGate } from "../../components/auth/admin-session-gate";
import { AuthProvider } from "../../components/auth/session-provider";

export default function AdminLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <AuthProvider>
      <AdminSessionGate>{children}</AdminSessionGate>
    </AuthProvider>
  );
}
