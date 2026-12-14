import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./AuthContext";
import AdminLayout from "./AdminLayout";
import Login from "./Login";
import Overview from "./Overview";
import Responses from "./Responses";
import Analytics from "./Analytics";
import Questions from "./Questions";
import Recipients from "./Recipients";
import Campaigns, { CampaignDetail } from "./Campaigns";
import AuditLog from "./AuditLog";
import Appointments from "./Appointments";
import Surveys from "./Surveys";
import EmployeePortal from "./EmployeePortal";
import AdminAccounts from "./AdminAccounts";
import { ForgotPassword, ResetPassword } from "./PasswordReset";
import { useAuth } from "./AuthContext";
import { homePath } from "./sections";

// Hides pages the role can't use (the API refuses them independently). Sends the person to
// their own landing page, never to a page they can't open (which would loop).
function Guard({ perm, children }) {
  const { can } = useAuth();
  return can(perm) ? children : <Navigate to={homePath(can)} replace />;
}

function Home() {
  const { can } = useAuth();
  return <Navigate to={homePath(can)} replace />;
}

export default function AdminRoot() {
  return (
    // .admin-ui scopes the dashboard theme (styles.css); public survey pages keep the site brand.
    <div className="admin-ui min-h-dvh">
    <AuthProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route element={<AdminLayout />}>
          <Route index element={<Guard perm="analytics:read"><Overview /></Guard>} />
          <Route path="responses/:type" element={<Guard perm="responses:read"><Responses /></Guard>} />
          <Route path="analytics" element={<Guard perm="analytics:read"><Analytics /></Guard>} />
          <Route path="surveys" element={<Guard perm="analytics:read"><Surveys /></Guard>} />
          <Route path="questions" element={<Guard perm="responses:read"><Questions /></Guard>} />
          <Route path="recipients" element={<Guard perm="recipients:read"><Recipients /></Guard>} />
          <Route path="campaigns" element={<Guard perm="campaigns:read"><Campaigns /></Guard>} />
          <Route path="campaigns/:id" element={<Guard perm="campaigns:read"><CampaignDetail /></Guard>} />
          <Route path="audit" element={<Guard perm="audit:read"><AuditLog /></Guard>} />
          <Route path="appointments" element={<Guard perm="appointments:read"><Appointments /></Guard>} />
          <Route path="employee-portal" element={<Guard perm="employee_portal:read"><EmployeePortal /></Guard>} />
          <Route path="accounts" element={<Guard perm="admin_users:manage"><AdminAccounts /></Guard>} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </AuthProvider>
    </div>
  );
}
