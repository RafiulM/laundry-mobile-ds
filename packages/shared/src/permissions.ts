import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

// Shared by the API (authoritative checks) and the mobile app (UI-only checks).
// Keep this file free of secrets and server-only imports.
//
// Laundry roles:
// - staff: can record orders, update statuses, record payments, manage customers.
// - owner: can do everything staff can, plus manage services, outlet settings,
//   staff accounts, and read reports.
export const statement = {
  ...defaultStatements,
  laundry: [
    "manage-services",
    "manage-users",
    "manage-settings",
    "read-reports",
  ],
} as const;

export const ac = createAccessControl(statement);

export const roles = {
  staff: ac.newRole({ laundry: [] }),
  owner: ac.newRole({
    ...adminAc.statements,
    laundry: [
      "manage-services",
      "manage-users",
      "manage-settings",
      "read-reports",
    ],
  }),
} as const;

export type AppRole = keyof typeof roles;

// New accounts get the staff role; owner is granted by seed or by an owner.
export const DEFAULT_ROLE = "staff" satisfies AppRole;
export const OWNER_ROLE = "owner" satisfies AppRole;
export const ADMIN_ROLES = ["owner"] satisfies AppRole[];

export type Permissions = Partial<{
  [Resource in keyof typeof statement]: (typeof statement)[Resource][number][];
}>;

export function roleHasPermission(
  role: string | null | undefined,
  permissions: Permissions,
) {
  const names = (role || DEFAULT_ROLE).split(",").map((name) => name.trim());
  return names.some((name) => {
    if (!Object.hasOwn(roles, name)) return false;
    return roles[name as AppRole].authorize(permissions).success;
  });
}
