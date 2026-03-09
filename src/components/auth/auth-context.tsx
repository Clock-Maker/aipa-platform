"use client";

import { createContext, useContext, useMemo } from "react";
import type { SessionUser } from "@/lib/auth";
import type { AppPermission } from "@/lib/authorization";

type AuthContextValue = {
  user: SessionUser;
  permissions: AppPermission[];
  hasPermission: (permission: AppPermission) => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  user,
  permissions,
  children,
}: {
  user: SessionUser;
  permissions: AppPermission[];
  children: React.ReactNode;
}) {
  const permissionSet = useMemo(() => new Set<AppPermission>(permissions), [permissions]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      permissions,
      hasPermission: (permission) => permissionSet.has(permission),
    }),
    [permissionSet, permissions, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuthContext deve ser usado dentro de AuthProvider.");
  }

  return context;
}
