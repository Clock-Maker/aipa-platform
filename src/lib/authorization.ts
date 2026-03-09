export const USER_ROLES = ["ADMIN", "ANALYST"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const APP_PERMISSIONS = [
  "dashboard:read",
  "assistant:read",
  "assistant:write",
  "checklist:read",
  "checklist:write",
  "checklist:delete",
  "incident:read",
  "incident:write",
  "incident:delete",
  "knowledge:read",
  "knowledge:write",
  "knowledge:delete",
  "briefing:read",
  "briefing:write",
  "briefing:delete",
  "auth:profile:read",
  "system:admin",
] as const;

export type AppPermission = (typeof APP_PERMISSIONS)[number];

const allPermissions = new Set<AppPermission>(APP_PERMISSIONS);

const permissionsByRole: Record<UserRole, Set<AppPermission>> = {
  ADMIN: new Set<AppPermission>(APP_PERMISSIONS),
  ANALYST: new Set<AppPermission>([
    "dashboard:read",
    "assistant:read",
    "assistant:write",
    "checklist:read",
    "checklist:write",
    "incident:read",
    "incident:write",
    "knowledge:read",
    "knowledge:write",
    "briefing:read",
    "briefing:write",
    "auth:profile:read",
  ]),
};

const roleSet = new Set<string>(USER_ROLES);

export function isUserRole(value: string): value is UserRole {
  return roleSet.has(value);
}

export function toUserRole(value: string | null | undefined): UserRole | null {
  if (!value) {
    return null;
  }

  return isUserRole(value) ? value : null;
}

export function isAppPermission(value: string): value is AppPermission {
  return allPermissions.has(value as AppPermission);
}

export function hasPermission(role: UserRole, permission: AppPermission): boolean {
  return permissionsByRole[role].has(permission);
}

export function listPermissionsForRole(role: UserRole): AppPermission[] {
  return [...permissionsByRole[role]].sort();
}
