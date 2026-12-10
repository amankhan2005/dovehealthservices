// Netlify same-origin proxy support.
//
// The website (https://dovehealthservices.com) forwards /api/survey/* to this API on Render
// (frontend/netlify.toml), so the dashboard's session cookie is a first-party cookie on the
// website's own domain. Netlify signs each proxied request ("signed proxy redirects"): an
// HS256 JWS in the X-Nf-Sign header, made with the shared SURVEY_PROXY_SECRET.
//
// - Only for a valid signature is the visitor's IP taken from Netlify's
//   X-Nf-Client-Connection-Ip header; otherwise every proxied request would look like it came
//   from a Netlify server (shared rate limits, useless audit IPs), and anyone calling Render
//   directly could fake the header.
// - With the secret set, sign-in and dashboard endpoints accept proxied requests only.

import net from "node:net";
import jwt from "jsonwebtoken";
import { config } from "../config.js";

export function netlifyProxyContext(req, res, next) {
  req.viaNetlifyProxy = false;
  const signature = req.headers["x-nf-sign"];
  if (config.proxySecret && signature) {
    try {
      jwt.verify(String(signature), config.proxySecret, { algorithms: ["HS256"], issuer: "netlify" });
      req.viaNetlifyProxy = true;
      const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
      const ip = String(req.headers["x-nf-client-connection-ip"] || "").trim() || forwarded;
      if (net.isIP(ip)) Object.defineProperty(req, "ip", { value: ip, configurable: true, enumerable: true });
    } catch {
      // Invalid or expired signature: treated as a direct request.
    }
  }
  next();
}

export function requireNetlifyProxy(req, res, next) {
  if (!config.proxySecret || req.viaNetlifyProxy || req.method === "OPTIONS") return next();
  return res.status(403).json({
    ok: false,
    code: "PROXY_REQUIRED",
    message: "Use the dashboard at the website's /admin address.",
  });
}
