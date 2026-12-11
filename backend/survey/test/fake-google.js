// A local stand-in for Google's OAuth token endpoint and signing keys, for tests.
// It signs ID tokens with a key generated for the test run and checks the client
// secret, redirect URI and PKCE verifier exactly as Google would.

import crypto from "node:crypto";
import http from "node:http";

export async function startFakeGoogle({ clientId, clientSecret, redirectUri }) {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const rogue = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
  const kid = "test-key-1";
  const codes = new Map();
  let tokenRequests = 0;

  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  function sign(claims, { key = privateKey, header = {} } = {}) {
    const h = b64({ alg: "RS256", typ: "JWT", kid, ...header });
    const p = b64(claims);
    const sig = crypto.sign("RSA-SHA256", Buffer.from(`${h}.${p}`), key).toString("base64url");
    return `${h}.${p}.${sig}`;
  }

  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const json = (status, obj) => {
        res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" });
        res.end(JSON.stringify(obj));
      };
      if (req.method === "GET" && req.url === "/jwks") {
        return json(200, { keys: [{ ...publicKey.export({ format: "jwk" }), kid, alg: "RS256", use: "sig" }] });
      }
      if (req.method === "POST" && req.url === "/token") {
        tokenRequests += 1;
        const f = new URLSearchParams(body);
        const entry = codes.get(f.get("code"));
        if (!entry) return json(400, { error: "invalid_grant" });
        codes.delete(f.get("code"));
        if (f.get("client_id") !== clientId || f.get("client_secret") !== clientSecret) return json(401, { error: "invalid_client" });
        if (f.get("redirect_uri") !== redirectUri || f.get("grant_type") !== "authorization_code") return json(400, { error: "invalid_request" });
        const challenge = crypto.createHash("sha256").update(f.get("code_verifier") || "").digest("base64url");
        if (challenge !== entry.challenge) return json(400, { error: "invalid_grant", error_description: "PKCE" });
        return json(200, { access_token: "x", token_type: "Bearer", id_token: entry.idToken });
      }
      json(404, { error: "not_found" });
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;

  return {
    base,
    // Prepares the code Google would hand back for this sign-in attempt.
    issueCode({ challenge, nonce, claims = {}, signWith, tokenOverride }) {
      const now = Math.floor(Date.now() / 1000);
      const full = { iss: "https://accounts.google.com", aud: clientId, azp: clientId, iat: now, exp: now + 3600, nonce, ...claims };
      const idToken = tokenOverride || sign(full, signWith === "rogue" ? { key: rogue } : {});
      const code = crypto.randomBytes(16).toString("hex");
      codes.set(code, { challenge, idToken });
      return code;
    },
    get tokenRequests() {
      return tokenRequests;
    },
    close: () => new Promise((r) => server.close(r)),
  };
}
