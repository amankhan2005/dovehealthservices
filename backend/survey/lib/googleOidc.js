// Google sign-in (OpenID Connect, authorization-code flow with PKCE) for the employee
// portal. No third-party library: Node's crypto verifies Google's RS256 signatures.
//
// Flow (routes/employee.js):
//   1. /auth/google/start    → random state, nonce and PKCE verifier kept in a short-lived,
//                               signed, HttpOnly cookie; the browser goes to Google.
//   2. /auth/google/callback → state must match the cookie; the code is exchanged with
//                               Google (server to server, with the client secret and PKCE
//                               verifier); the returned ID token is verified HERE:
//                               signature (Google's published keys), issuer, audience,
//                               expiry, nonce. Only then are its claims used. Nothing the
//                               browser sends about the person's identity is trusted.

import crypto from "node:crypto";
import { config } from "../config.js";

const GOOGLE = {
  auth: "https://accounts.google.com/o/oauth2/v2/auth",
  token: "https://oauth2.googleapis.com/token",
  jwks: "https://www.googleapis.com/oauth2/v3/certs",
};
const ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);
const CLOCK_SKEW_S = 60;

function endpoints() {
  // Tests point at a local stand-in (config only honours this when NODE_ENV=test).
  const base = config.employee.testGoogleBase;
  return base ? { auth: `${base}/auth`, token: `${base}/token`, jwks: `${base}/jwks` } : GOOGLE;
}

export const redirectUri = () => `${config.employee.portalUrl}/api/survey/employee/auth/google/callback`;

const b64url = (buf) => Buffer.from(buf).toString("base64url");

export function newAuthRequest() {
  const state = b64url(crypto.randomBytes(24));
  const nonce = b64url(crypto.randomBytes(24));
  const verifier = b64url(crypto.randomBytes(48));
  const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
  const params = new URLSearchParams({
    client_id: config.employee.googleClientId,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  // A hint only (Google pre-selects workplace accounts); the server enforces the domain.
  if (config.employee.allowedDomains.length === 1) params.set("hd", config.employee.allowedDomains[0]);
  return { url: `${endpoints().auth}?${params}`, state, nonce, verifier };
}

// ---------------------------------------------------------------- keys

let jwksCache = { keys: new Map(), expiresAt: 0 };
let lastForcedRefresh = 0;

async function fetchJwks() {
  const res = await fetch(endpoints().jwks, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Google keys request failed (${res.status})`);
  const body = await res.json();
  const keys = new Map();
  for (const jwk of body.keys || []) {
    if (jwk.kty === "RSA" && jwk.kid && (!jwk.use || jwk.use === "sig")) {
      keys.set(jwk.kid, crypto.createPublicKey({ key: { kty: "RSA", n: jwk.n, e: jwk.e }, format: "jwk" }));
    }
  }
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get("cache-control") || "")?.[1]) || 3600;
  jwksCache = { keys, expiresAt: Date.now() + Math.min(maxAge, 86_400) * 1000 };
}

async function publicKey(kid) {
  if (Date.now() > jwksCache.expiresAt) await fetchJwks();
  let key = jwksCache.keys.get(kid);
  // Google rotates keys: refresh once for an unknown key id (at most once a minute).
  if (!key && Date.now() - lastForcedRefresh > 60_000) {
    lastForcedRefresh = Date.now();
    await fetchJwks();
    key = jwksCache.keys.get(kid);
  }
  return key || null;
}

export function resetGoogleKeyCache() {
  jwksCache = { keys: new Map(), expiresAt: 0 };
  lastForcedRefresh = 0;
}

// ---------------------------------------------------------------- tokens

export class OidcError extends Error {
  constructor(reason) {
    super(`Google sign-in failed: ${reason}`);
    this.reason = reason;
  }
}

function decodePart(part) {
  try {
    return JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
  } catch {
    throw new OidcError("malformed_token");
  }
}

// Verifies a Google ID token and returns its claims.
export async function verifyIdToken(idToken, { nonce }) {
  const parts = String(idToken || "").split(".");
  if (parts.length !== 3) throw new OidcError("malformed_token");
  const header = decodePart(parts[0]);
  const claims = decodePart(parts[1]);
  if (header.alg !== "RS256" || typeof header.kid !== "string") throw new OidcError("unexpected_algorithm");

  const key = await publicKey(header.kid);
  if (!key) throw new OidcError("unknown_key");
  const signed = crypto.verify("RSA-SHA256", Buffer.from(`${parts[0]}.${parts[1]}`), key, Buffer.from(parts[2], "base64url"));
  if (!signed) throw new OidcError("bad_signature");

  const now = Math.floor(Date.now() / 1000);
  const clientId = config.employee.googleClientId;
  const audOk = Array.isArray(claims.aud) ? claims.aud.includes(clientId) && claims.azp === clientId : claims.aud === clientId;
  if (!ISSUERS.has(claims.iss)) throw new OidcError("wrong_issuer");
  if (!audOk) throw new OidcError("wrong_audience");
  if (typeof claims.exp !== "number" || claims.exp + CLOCK_SKEW_S < now) throw new OidcError("expired");
  if (typeof claims.iat !== "number" || claims.iat - CLOCK_SKEW_S > now) throw new OidcError("issued_in_future");
  if (!nonce || typeof claims.nonce !== "string" || claims.nonce.length !== nonce.length || !crypto.timingSafeEqual(Buffer.from(claims.nonce), Buffer.from(nonce))) {
    throw new OidcError("nonce_mismatch");
  }
  if (typeof claims.sub !== "string" || !claims.sub || claims.sub.length > 255) throw new OidcError("missing_subject");
  return claims;
}

// Exchanges the authorization code (server to server). Returns the verified ID token claims.
export async function exchangeCode({ code, verifier, nonce }) {
  const res = await fetch(endpoints().token, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      code_verifier: verifier,
      client_id: config.employee.googleClientId,
      client_secret: config.employee.googleClientSecret,
      redirect_uri: redirectUri(),
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => {
    throw new OidcError("token_request_failed");
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || typeof body.id_token !== "string") throw new OidcError("token_exchange_rejected");
  return verifyIdToken(body.id_token, { nonce });
}
