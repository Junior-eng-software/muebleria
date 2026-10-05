"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Modal } from "../../ui/modal";

const defaultDescription =
  "Tienes cambios sin guardar. Si sales ahora, se perderán los cambios realizados en este formulario.";

interface LeaveGuard {
  dirty: boolean;
  description?: string;
}

interface PendingNavigation {
  navigate: () => void;
  returnFocus: HTMLElement | null;
  description: string;
}

interface AdminNavigationGuardContextValue {
  register: (owner: symbol, guard: LeaveGuard) => void;
  unregister: (owner: symbol) => void;
  canNavigate: (
    navigate: () => void,
    returnFocus?: HTMLElement | null,
  ) => boolean;
}

const AdminNavigationGuardContext =
  createContext<AdminNavigationGuardContextValue | null>(null);

export function AdminNavigationGuardProvider({
  children,
}: {
  children: ReactNode;
}) {
  const guards = useRef(new Map<symbol, LeaveGuard>());
  const pendingRef = useRef<PendingNavigation | null>(null);
  const [pending, setPending] = useState<PendingNavigation | null>(null);

  const register = useCallback((owner: symbol, guard: LeaveGuard) => {
    guards.current.set(owner, guard);
  }, []);
  const unregister = useCallback((owner: symbol) => {
    guards.current.delete(owner);
  }, []);
  const canNavigate = useCallback(
    (navigate: () => void, returnFocus: HTMLElement | null = null) => {
      if (pendingRef.current) return false;
      const active = [...guards.current.values()].find((guard) => guard.dirty);
      if (!active) return true;
      const next = {
        navigate,
        returnFocus,
        description: active.description ?? defaultDescription,
      };
      pendingRef.current = next;
      setPending(next);
      return false;
    },
    [],
  );

  const keepEditing = useCallback(() => {
    const returnFocus = pendingRef.current?.returnFocus;
    pendingRef.current = null;
    setPending(null);
    window.setTimeout(() => {
      if (returnFocus?.isConnected) returnFocus.focus();
    }, 0);
  }, []);

  const discardChanges = useCallback(() => {
    const navigation = pendingRef.current?.navigate;
    pendingRef.current = null;
    guards.current.clear();
    setPending(null);
    navigation?.();
  }, []);

  const value = useMemo(
    () => ({ register, unregister, canNavigate }),
    [register, unregister, canNavigate],
  );

  return (
    <AdminNavigationGuardContext.Provider value={value}>
      {children}
      <Modal
        isOpen={pending !== null}
        onClose={keepEditing}
        title="Descartar cambios"
        description={pending?.description ?? defaultDescription}
      >
        <div className="space-y-4 text-sm text-gray-700">
          <div className="flex justify-end gap-3 border-t pt-4">
            <button
              type="button"
              onClick={keepEditing}
              className="rounded border px-4 py-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black"
            >
              Seguir editando
            </button>
            <button
              type="button"
              onClick={discardChanges}
              className="rounded bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2"
            >
              Descartar cambios
            </button>
          </div>
        </div>
      </Modal>
    </AdminNavigationGuardContext.Provider>
  );
}

export function useAdminNavigationGuard() {
  const context = useContext(AdminNavigationGuardContext);
  if (!context) {
    throw new Error(
      "useAdminNavigationGuard requires AdminNavigationGuardProvider",
    );
  }
  return context;
}

export function useRegisterAdminLeaveGuard(
  dirty: boolean,
  description?: string,
) {
  const { register, unregister } = useAdminNavigationGuard();
  const owner = useRef(Symbol("admin-leave-guard"));

  useEffect(() => {
    register(owner.current, { dirty, description });
  }, [register, dirty, description]);

  useEffect(() => () => unregister(owner.current), [unregister]);
}
