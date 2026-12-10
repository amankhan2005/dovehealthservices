// Masking rules (proposal section 7, as confirmed by Dove Health):
//   Email  → abc***@gmail.com  (first 1–3 characters of the name, never more than half of it)
//   Phone  → +1 (***) ***-1234

export function maskEmail(email) {
  const value = String(email || "").trim();
  const at = value.lastIndexOf("@");
  if (at < 1) return value ? "****" : "";
  const local = value.slice(0, at);
  const domain = value.slice(at + 1);

  const keep = Math.max(1, Math.min(3, Math.floor(local.length / 2)));
  const shown = `${local.slice(0, keep)}***`;
  return `${shown}@${domain}`;
}

export function maskPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  const last4 = digits.slice(-4).padStart(4, "*");
  const country = digits.length > 10 ? digits.slice(0, digits.length - 10) : "1";
  return `+${country} (***) ***-${last4}`;
}

export function normalisePhone(phone) {
  const raw = String(phone || "").trim();
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return raw.startsWith("+") ? `+${digits}` : digits;
}
