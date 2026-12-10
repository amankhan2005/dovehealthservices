import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ command, mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), "VITE_"), ...process.env };
  // The portal calls /api/survey on its own origin (Netlify proxies it to Render in
  // production). VITE_SURVEY_API_URL is only for set-ups without that proxy.
  if (command === "build" && mode === "production") {
    const url = env.VITE_SURVEY_API_URL || "";
    if (url && !/^https:\/\//.test(url) && !env.ALLOW_INSECURE_API_URL) {
      throw new Error("VITE_SURVEY_API_URL must be an https:// origin (or unset to use the website's /api/survey proxy).");
    }
  }
  return {
    // Production: the portal is copied into the main website's build under
    // /survey-app/ and served at /survey/* and /admin/* by Netlify rewrites
    // (frontend/netlify.toml). Its assets live under /survey-app/ so they can't
    // collide with the main website's files or routes. Dev server: served at /.
    base: command === "build" ? "/survey-app/" : "/",
    plugins: [tailwindcss(), react()],
    server: {
      // Same-origin in development too: /api → the local API (cookies stay first-party).
      proxy: { "/api": { target: env.DEV_API_PROXY || "http://localhost:10000", changeOrigin: false } },
    },
    build: {
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: { react: ["react", "react-dom", "react-router-dom"] },
        },
      },
    },
  };
});
