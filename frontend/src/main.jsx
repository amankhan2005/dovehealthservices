 import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

import { SettingsProvider } from "./context/SettingsContext";  // ⭐ IMPORTANT
import { isEmployeeHost } from "./employee/site";

// employee.dovehealthservices.com serves the employee portal (its own bundle chunk);
// every other host serves the main website, unchanged.
const EmployeeApp = lazy(() => import("./employee/EmployeeApp"));

const root = ReactDOM.createRoot(document.getElementById("root"));

if (isEmployeeHost()) {
  root.render(
    <React.StrictMode>
      <BrowserRouter>
        <Suspense fallback={null}>
          <EmployeeApp />
        </Suspense>
      </BrowserRouter>
    </React.StrictMode>
  );
} else {
  root.render(
    <React.StrictMode>

      {/* ⭐⭐ PROVIDER MUST WRAP EVERYTHING ⭐⭐ */}
      <SettingsProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </SettingsProvider>

    </React.StrictMode>
  );
}
