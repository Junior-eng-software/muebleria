"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useAuth } from "../../auth/session-provider";
import { useAdminNavigationGuard } from "./admin-navigation-guard";

export interface Breadcrumb {
  label: string;
  href?: string;
}

const navItems = [
  { label: "Panel", href: "/admin" },
  { label: "Categorías", href: "/admin/categories" },
  { label: "Productos", href: "/admin/products" },
] as const;

function normalizedPath(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

function isSectionActive(pathname: string, href: string): boolean {
  return (
    pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`))
  );
}

function breadcrumbsFor(pathname: string): Breadcrumb[] {
  const panel: Breadcrumb = { label: "Panel", href: "/admin" };

  if (pathname === "/admin") return [{ label: "Panel" }];

  if (pathname === "/admin/categories") {
    return [panel, { label: "Categorías" }];
  }
  if (pathname.startsWith("/admin/categories/")) {
    return [
      panel,
      { label: "Categorías", href: "/admin/categories" },
      {
        label:
          pathname === "/admin/categories/new"
            ? "Nueva categoría"
            : "Editar categoría",
      },
    ];
  }

  if (pathname === "/admin/products") {
    return [panel, { label: "Productos" }];
  }
  if (pathname.startsWith("/admin/products/")) {
    return [
      panel,
      { label: "Productos", href: "/admin/products" },
      {
        label:
          pathname === "/admin/products/new"
            ? "Nuevo producto"
            : "Editar producto",
      },
    ];
  }

  return [panel, { label: "Página no disponible" }];
}

export function AdminBreadcrumbs({
  items,
  onNavigate,
}: {
  items: Breadcrumb[];
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}) {
  if (items.length === 0) return null;

  return (
    <nav aria-label="Navegación secundaria (breadcrumbs)" className="mb-6 flex">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-500">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${index}-${item.label}`} className="flex items-center">
              {isLast || !item.href ? (
                <span
                  className="font-medium text-gray-900"
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </span>
              ) : (
                <>
                  <Link
                    href={item.href}
                    onClick={(event) => onNavigate(event, item.href!)}
                    className="hover:text-gray-900 focus:underline focus:outline-none"
                  >
                    {item.label}
                  </Link>
                  <span className="ml-2 text-gray-400" aria-hidden="true">
                    /
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = normalizedPath(usePathname() ?? "/admin");
  const router = useRouter();
  const { signOut } = useAuth();
  const { canNavigate } = useAdminNavigationGuard();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const mobileDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = mobileDialogRef.current;
    if (!dialog) return;

    if (mobileMenuOpen && !dialog.open) {
      dialog.showModal();
      closeButtonRef.current?.focus();
    } else if (!mobileMenuOpen && dialog.open) {
      dialog.close();
      menuButtonRef.current?.focus();
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const closeAtDesktopBreakpoint = () => {
      if (window.innerWidth >= 768) setMobileMenuOpen(false);
    };
    window.addEventListener("resize", closeAtDesktopBreakpoint);
    return () => window.removeEventListener("resize", closeAtDesktopBreakpoint);
  }, []);

  const handleLogout = async () => {
    await signOut();
    router.replace("/admin/login");
  };

  const handleLinkClick = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
    fromDrawer = false,
  ) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const returnFocus = fromDrawer
      ? menuButtonRef.current
      : event.currentTarget;
    if (!canNavigate(() => router.push(href), returnFocus))
      event.preventDefault();
    if (fromDrawer) setMobileMenuOpen(false);
  };

  const renderNavLinks = (fromDrawer = false) =>
    navItems.map((item) => {
      const isActive = isSectionActive(pathname, item.href);
      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={isActive ? "page" : undefined}
          onClick={(event) => handleLinkClick(event, item.href, fromDrawer)}
          className={`flex items-center rounded px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-black ${
            isActive
              ? "bg-gray-100 text-gray-900"
              : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
          }`}
        >
          {item.label}
        </Link>
      );
    });

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 md:flex-row">
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-white md:flex">
        <div className="flex h-16 shrink-0 items-center border-b px-6">
          <span className="text-lg font-semibold tracking-tight text-gray-900">
            Administración
          </span>
        </div>
        <nav
          className="flex-1 space-y-1 overflow-y-auto p-4"
          aria-label="Navegación principal"
        >
          {renderNavLinks()}
        </nav>
        <div className="border-t p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center rounded px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-black"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      <header className="flex h-16 shrink-0 items-center justify-between border-b bg-white px-4 md:hidden">
        <span className="text-lg font-semibold text-gray-900">
          Administración
        </span>
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="rounded p-2 text-gray-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-black"
          aria-label="Abrir menú"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-menu"
          aria-haspopup="dialog"
        >
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>
      </header>

      <dialog
        ref={mobileDialogRef}
        id="mobile-menu"
        aria-label="Menú principal móvil"
        aria-modal="true"
        onCancel={(event) => {
          event.preventDefault();
          setMobileMenuOpen(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            setMobileMenuOpen(false);
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setMobileMenuOpen(false);
        }}
        className="fixed inset-0 z-50 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-transparent p-0 backdrop:bg-black/50 md:hidden"
      >
        <aside className="relative flex h-full w-64 max-w-[calc(100vw-3rem)] flex-col bg-white shadow-xl">
          <div className="flex h-16 items-center justify-between border-b px-4">
            <span className="text-lg font-semibold text-gray-900">Menú</span>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded p-2 text-gray-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-black"
              aria-label="Cerrar menú"
            >
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          <nav
            className="flex-1 space-y-1 overflow-y-auto p-4"
            aria-label="Navegación móvil"
          >
            {renderNavLinks(true)}
          </nav>
          <div className="border-t p-4">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center rounded px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-black"
            >
              Cerrar sesión
            </button>
          </div>
        </aside>
      </dialog>

      <div className="min-w-0 flex-1 overflow-y-auto bg-white md:bg-gray-50">
        <div className="px-4 pt-4 md:px-8 md:pt-8">
          <AdminBreadcrumbs
            items={breadcrumbsFor(pathname)}
            onNavigate={handleLinkClick}
          />
        </div>
        <div className="bg-white md:mx-8 md:mb-8 md:rounded md:border md:shadow-sm">
          {children}
        </div>
      </div>
    </div>
  );
}
