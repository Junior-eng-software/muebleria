import type { Metadata } from "next";
import type { ReactNode } from "react";

import { ToastProvider } from "../components/ui/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mueblería",
  description: "Base técnica de la aplicación web de Mueblería.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es">
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
