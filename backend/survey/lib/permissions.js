// Permissions: there is exactly one admin role, Super Admin, with full access.
//
// Accounts left over from the earlier multi-role design ("hr_admin", "viewer")
// get no permissions at all, and requireAdmin / login refuse them, so they can't
// reach any admin API. Revealing full contact details and exporting them is
// open to every Super Admin and always recorded in the audit log.

export const SUPER_ADMIN_PERMISSIONS = [
  "responses:read", "responses:delete", "analytics:read", "reports:export",
  "questions:manage", "surveys:manage", "recipients:read", "recipients:manage",
  "campaigns:read", "campaigns:manage", "audit:read",
  "appointments:read", "appointments:manage",
  "employee_portal:read", "employee_portal:manage",
  "contacts:reveal",
];

export function isSuperAdmin(user) {
  return user?.role === "super_admin";
}

export function permissionsFor(user) {
  return isSuperAdmin(user) ? [...SUPER_ADMIN_PERMISSIONS] : [];
}

export function can(user, permission) {
  return permissionsFor(user).includes(permission);
}
