import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import PublicLayout from "./pages/PublicLayout";
import SurveyPage from "./pages/SurveyPage";
import Privacy from "./pages/Privacy";
import Unsubscribe from "./pages/Unsubscribe";
import NotFound from "./pages/NotFound";
import { Spinner } from "./components/ui";

// The admin area is a separate bundle: survey respondents never download it.
const AdminRoot = lazy(() => import("./admin/AdminRoot"));

const loading = <div className="grid min-h-dvh place-items-center text-muted"><Spinner className="size-6" /></div>;

export default function App() {
  return (
    // Served on the main website's domain: public client feedback at /survey, the Super
    // Admin dashboard at /admin/*. Every other path belongs to the main website. The
    // employee portal is a separate site: employee.dovehealthservices.com.
    <Routes>
      {/* Only reached in local development; in production "/" is the main website. */}
      <Route index element={<Navigate to="/survey" replace />} />
      {/* Public CLIENT feedback (anyone, no sign-in). The employee survey is not here: it is
          in the employee portal (employee.dovehealthservices.com), after Google sign-in. */}
      <Route path="survey" element={<PublicLayout />}>
        <Route index element={<SurveyPage fixedType="client" />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="unsubscribe" element={<Unsubscribe />} />
        <Route path="client" element={<SurveyPage fixedType="client" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      {/* Earlier public address of the client survey. */}
      <Route path="feedback" element={<Navigate to="/survey" replace />} />
      <Route
        path="admin/*"
        element={
          <Suspense fallback={loading}>
            <AdminRoot />
          </Suspense>
        }
      />
      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
