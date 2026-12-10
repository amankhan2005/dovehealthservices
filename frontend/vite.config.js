import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import process from "node:process";

// One project, two pages:
//   index.html   → the main website (src/main.jsx)
//   portal.html  → the Survey Portal and Super Admin dashboard (src/portal/main.jsx),
//                  served for /survey/* and /admin/* (Netlify rewrites in netlify.toml;
//                  the dev/preview server below does the same).
// Each page loads only its own code and CSS, so the two can't affect each other.

const PORTAL_PATHS = /^\/(survey|admin)(\/|$)/;

function portalPages() {
  const rewrite = (req, res, next) => {
    if (PORTAL_PATHS.test((req.url || "").split("?")[0])) req.url = "/portal.html";
    next();
  };
  return {
    name: "dove-portal-pages",
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), "VITE_"), ...process.env };
  // The portal calls /api/survey on its own origin (Netlify's signed proxy forwards it to
  // Render). VITE_SURVEY_API_URL is only for set-ups without that proxy.
  if (command === "build" && mode === "production") {
    const url = env.VITE_SURVEY_API_URL || "";
    if (url && !/^https:\/\//.test(url) && !env.ALLOW_INSECURE_API_URL) {
      throw new Error("VITE_SURVEY_API_URL must be an https:// origin (or unset to use the website's /api/survey proxy).");
    }
  }

  return {
    plugins: [tailwindcss(), react(), portalPages()],
    server: {
      // The portal is same-origin in development too: /api/survey → the local API.
      proxy: { "/api/survey": { target: env.DEV_API_PROXY || "http://localhost:10000", changeOrigin: false } },
    },
    build: {
      sourcemap: false,
      rollupOptions: {
        input: {
          main: fileURLToPath(new URL("./index.html", import.meta.url)),
          portal: fileURLToPath(new URL("./portal.html", import.meta.url)),
        },
        // React and the router are shared by both pages: one cached file.
        output: { manualChunks: { react: ["react", "react-dom", "react-router-dom"], icons: ["lucide-react"] } },
      },
    },
  };
});
