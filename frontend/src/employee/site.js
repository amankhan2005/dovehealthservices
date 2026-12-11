// Which site is this? The same build serves the main website (dovehealthservices.com)
// and the employee portal (employee.dovehealthservices.com, a domain alias of the same
// Netlify site). VITE_EMPLOYEE_PORTAL_URL / VITE_MAIN_SITE_URL only change these for
// local or preview builds.

export const EMPLOYEE_PORTAL_URL = (import.meta.env.VITE_EMPLOYEE_PORTAL_URL || "https://employee.dovehealthservices.com").replace(/\/+$/, "");
export const MAIN_SITE_URL = (import.meta.env.VITE_MAIN_SITE_URL || "https://dovehealthservices.com").replace(/\/+$/, "");

export function isEmployeeHost(hostname = window.location.hostname) {
  let portalHost = "";
  try {
    portalHost = new URL(EMPLOYEE_PORTAL_URL).hostname;
  } catch {
    // ignore a malformed build setting
  }
  return hostname === portalHost || hostname.startsWith("employee.");
}
