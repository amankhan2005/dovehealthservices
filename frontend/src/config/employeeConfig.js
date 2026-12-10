// src/config/employeeConfig.js
//
// Employee section settings.
//
// The employee password is checked by the API (POST /api/employee/access,
// server variable EMPLOYEE_PORTAL_PASSWORD) and the forms list is returned only
// after a correct password (backend/config/employeeForms.js). Neither is part
// of this public website bundle. Do not add VITE_EMPLOYEE_PASSWORD back: every
// VITE_ variable is readable by anyone who loads the site.

// Where the unlocked forms are kept for the browser tab session.
export const EMPLOYEE_SESSION_KEY = "dove_employee_access";
