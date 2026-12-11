// Decides whether a verified Google identity belongs to the organisation.
//
// The email comes only from a Google ID token that has already been verified
// (lib/googleOidc.js) — never from the browser. It is normalised and parsed into
// local part and domain, and the domain must EQUAL one of the configured company
// domains. Suffix matching is deliberately not used: "evil-dovehealthservices.com",
// "dovehealthservices.com.evil.net" and "staff.dovehealthservices.com" are all refused,
// as is any address with non-ASCII lookalike characters.

const LOCAL_RE = /^[a-z0-9](?:[a-z0-9._'+-]{0,62}[a-z0-9_'+-])?$/;
const LABEL_RE = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;

// Returns { email, domain } for a well-formed address, otherwise null.
export function parseEmail(raw) {
  if (typeof raw !== "string") return null;
  // Plain ASCII only, checked BEFORE lowercasing: Unicode normalisation or case
  // mapping can fold lookalikes into ASCII (full-width letters, the Kelvin sign "K" → "k").
  // eslint-disable-next-line no-control-regex
  if (/[^\x00-\x7f]/.test(raw)) return null;
  const email = raw.trim().toLowerCase();
  if (!email || email.length > 254) return null;
  const at = email.indexOf("@");
  if (at <= 0 || at !== email.lastIndexOf("@")) return null;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (!LOCAL_RE.test(local) || local.includes("..")) return null;
  const labels = domain.split(".");
  if (labels.length < 2 || !labels.every((l) => LABEL_RE.test(l))) return null;
  return { email, domain };
}

// Reasons are recorded (without the address) in the audit log and shown to the person.
export function checkCompanyIdentity(claims, { allowedDomains, requireWorkspace }) {
  if (claims?.email_verified !== true && claims?.email_verified !== "true") return { ok: false, reason: "email_not_verified" };
  const parsed = parseEmail(claims.email);
  if (!parsed) return { ok: false, reason: "invalid_email" };
  if (!allowedDomains.includes(parsed.domain)) return { ok: false, reason: "domain_not_allowed", domain: parsed.domain };
  // Google sets "hd" only for accounts managed by a Google Workspace organisation.
  if (requireWorkspace && String(claims.hd || "").toLowerCase() !== parsed.domain) {
    return { ok: false, reason: "not_workspace_account", domain: parsed.domain };
  }
  return { ok: true, email: parsed.email, domain: parsed.domain };
}
