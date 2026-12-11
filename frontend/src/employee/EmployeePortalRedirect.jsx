import { useEffect } from "react";
import { EMPLOYEE_PORTAL_URL } from "./site";

// The main website's former /employee page: the employee portal now has its own address.
// (Netlify also redirects /employee on the server; this covers in-app navigation.)
export default function EmployeePortalRedirect() {
  useEffect(() => {
    window.location.replace(EMPLOYEE_PORTAL_URL);
  }, []);
  return (
    <p className="dh-container" style={{ padding: "64px 0" }}>
      Opening the employee portal… <a href={EMPLOYEE_PORTAL_URL}>Continue</a>
    </p>
  );
}
