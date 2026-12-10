import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ command, mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), "VITE_"), ...process.env };
  // A production build without an API URL would silently call http://localhost.
  if (command === "build" && mode === "production") {
    const url = env.VITE_API_URL || "";
    if (!/^https:\/\//.test(url) && !env.ALLOW_INSECURE_API_URL) {
      throw new Error("VITE_API_URL must be set to the https:// API origin for production builds (e.g. https://api.dovehealthservices.com).");
    }
  }
  return {
    // Production: the portal is copied into the main website's build under
    // /survey-app/ and served at /survey/* and /admin/* by Netlify rewrites
    // (frontend/netlify.toml). Its assets live under /survey-app/ so they can't
    // collide with the main website's files or routes. Dev server: served at /.
    base: command === "build" ? "/survey-app/" : "/",
    plugins: [tailwindcss(), react()],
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
