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
import { useAuth } from "./AuthContext";

function Guard({ perm, children }) {
  const { can } = useAuth();
  return can(perm) ? children : <Navigate to="/admin" replace />;
}

export default function AdminRoot() {
  return (
    // .admin-ui scopes the dashboard theme (styles.css); public survey pages keep the site brand.
    <div className="admin-ui min-h-dvh">
    <AuthProvider>
      <Routes>
        <Route path="login" element={<Login />} />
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
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
    </div>
  );
}
