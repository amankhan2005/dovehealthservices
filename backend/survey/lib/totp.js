// Time-based one-time passwords (RFC 6238, HMAC-SHA1, 30-second steps, 6 digits) —
// the format used by Google Authenticator, Microsoft Authenticator, 1Password, etc.
// No dependency: Node's crypto only.

import crypto from "node:crypto";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const TOTP_STEP_SECONDS = 30;
export const TOTP_DIGITS = 6;

export function base32Encode(buf) {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(str) {
  const clean = String(str).toUpperCase().replace(/[\s=-]/g, "");
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of clean) {
    const idx = ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error("Invalid base32 secret.");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

// 160-bit secret, as recommended by RFC 4226.
export function newTotpSecret() {
  return base32Encode(crypto.randomBytes(20));
}

export function hotp(key, counter, digits = TOTP_DIGITS) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const mac = crypto.createHmac("sha1", key).update(msg).digest();
  const offset = mac[mac.length - 1] & 0x0f;
  const bin = ((mac[offset] & 0x7f) << 24) | (mac[offset + 1] << 16) | (mac[offset + 2] << 8) | mac[offset + 3];
  return String(bin % 10 ** digits).padStart(digits, "0");
}

export function totpStep(time = Date.now()) {
  return Math.floor(time / 1000 / TOTP_STEP_SECONDS);
}

export function totpCode(secret, time = Date.now(), digits = TOTP_DIGITS) {
  return hotp(base32Decode(secret), totpStep(time), digits);
}

// Accepts the current step and one step either side (clock drift). Returns the
// matched step, or null. Codes from a step at or before `lastStep` are refused,
// so a code can't be replayed.
export function verifyTotp(secret, code, { time = Date.now(), window = 1, lastStep = -1 } = {}) {
  const value = String(code || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(value)) return null;
  const key = base32Decode(secret);
  const now = totpStep(time);
  for (let step = now - window; step <= now + window; step += 1) {
    if (step <= lastStep) continue;
    const expected = hotp(key, step);
    if (crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(value))) return step;
  }
  return null;
}

export function otpauthUri({ secret, account, issuer = "Dove Health" }) {
  const label = encodeURIComponent(`${issuer}:${account}`);
  const params = new URLSearchParams({ secret, issuer, algorithm: "SHA1", digits: String(TOTP_DIGITS), period: String(TOTP_STEP_SECONDS) });
  return `otpauth://totp/${label}?${params}`;
}

// One-time recovery codes: 10 × "xxxxx-xxxxx" (50 bits each). Only hashes are stored.
export function newRecoveryCodes(count = 10) {
  return Array.from({ length: count }, () => {
    const s = base32Encode(crypto.randomBytes(7)).slice(0, 10).toLowerCase();
    return `${s.slice(0, 5)}-${s.slice(5)}`;
  });
}

export function hashRecoveryCode(code) {
  const normal = String(code || "").toLowerCase().replace(/[^a-z2-7]/g, "");
  return crypto.createHash("sha256").update(`dove-recovery:${normal}`).digest("hex");
}
