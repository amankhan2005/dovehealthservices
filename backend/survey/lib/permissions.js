// Role-based permissions for the Admin Panel. Enforced on the server: every admin route
// names the permission it needs (requirePermission), so hiding a menu item is never the
// only protection.
//
//   super_admin  everything, including admin account management and the audit log
//   admin        the whole business Admin Panel (dashboard, appointments incl. spam, trash,
//                permanent deletion and email retries, surveys, employee portal, reports);
//                no account management, no audit log
//   manager      appointments and enquiries only: view (with the customer details needed to
//                handle them), change status, see confirmation email status. No spam, trash,
//                deletion, email retries, dashboard, analytics or any other section.
//
// Accounts with any other role (the retired "hr_admin"/"viewer") get nothing.

const BUSINESS = [
  "analytics:read", "responses:read", "responses:delete", "reports:export",
  "questions:manage", "surveys:manage", "recipients:read", "recipients:manage",
  "campaigns:read", "campaigns:manage",
  "appointments:read", "appointments:manage",
  "appointments:spam", "appointments:trash", "appointments:email",
  "employee_portal:read", "employee_portal:manage",
  "contacts:reveal", "system:read",
];

export const ROLE_PERMISSIONS = Object.freeze({
  super_admin: Object.freeze([...BUSINESS, "audit:read", "admin_users:manage"]),
  admin: Object.freeze([...BUSINESS]),
  manager: Object.freeze(["appointments:read", "appointments:manage"]),
});

// Kept for existing imports: the Super Admin's full list.
export const SUPER_ADMIN_PERMISSIONS = ROLE_PERMISSIONS.super_admin;

export const ROLE_LABELS = { super_admin: "Super Admin", admin: "Admin", manager: "Manager" };

export function isSuperAdmin(user) {
  return user?.role === "super_admin";
}

const grantsOf = (user) => (user && Object.hasOwn(ROLE_PERMISSIONS, user.role) ? ROLE_PERMISSIONS[user.role] : []);

export function permissionsFor(user) {
  return [...grantsOf(user)];
}

export function can(user, permission) {
  return grantsOf(user).includes(permission);
}
