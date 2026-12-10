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

// Why a signature was or wasn't accepted — shown by the public health check so the
// set-up can be verified without revealing any secret:
//   absent             no X-Nf-Sign header (Netlify isn't signing: secret missing in Netlify,
//                      or the site wasn't redeployed after adding it; or a direct request)
//   unverifiable       a signature arrived but this API has no SURVEY_PROXY_SECRET
//   valid              signature verified: the two secrets match
//   invalid-signature  the secrets differ
//   expired / wrong-issuer / malformed
function verifySignature(signature) {
  if (!signature) return "absent";
  if (!config.proxySecret) return "unverifiable";
  try {
    // The shared-secret HMAC is the proof. A token that names an issuer must name Netlify.
    const payload = jwt.verify(String(signature), config.proxySecret, { algorithms: ["HS256"], clockTolerance: 60 });
    if (payload && typeof payload === "object" && payload.iss !== undefined && payload.iss !== "netlify") return "wrong-issuer";
    return "valid";
  } catch (err) {
    if (err?.name === "TokenExpiredError") return "expired";
    if (/invalid signature/i.test(err?.message || "")) return "invalid-signature";
    return "malformed";
  }
}

export function netlifyProxyContext(req, res, next) {
  req.proxySignature = verifySignature(req.headers["x-nf-sign"]);
  req.viaNetlifyProxy = req.proxySignature === "valid";
  if (req.viaNetlifyProxy) {
    const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
    const ip = String(req.headers["x-nf-client-connection-ip"] || "").trim() || forwarded;
    if (net.isIP(ip)) Object.defineProperty(req, "ip", { value: ip, configurable: true, enumerable: true });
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
