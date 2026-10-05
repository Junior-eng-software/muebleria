import type { ReactNode } from "react";

import { AdminSessionGate } from "../../components/auth/admin-session-gate";
import { AuthProvider } from "../../components/auth/session-provider";
import { AdminShell } from "../../components/admin/shell/admin-shell";
import { AdminNavigationGuardProvider } from "../../components/admin/shell/admin-navigation-guard";

export default function AdminLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <AuthProvider>
      <AdminSessionGate>
        <AdminNavigationGuardProvider>
          <AdminShell>{children}</AdminShell>
        </AdminNavigationGuardProvider>
      </AdminSessionGate>
    </AuthProvider>
  );
}
