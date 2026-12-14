// Admin Panel passwords: hashing, the password policy and temporary passwords.
//
// Hashing: bcrypt (cost 12 in production) over a SHA-256 pre-hash of the password. The
// pre-hash (base64, 44 ASCII characters) avoids bcrypt's silent 72-byte truncation and NUL
// handling, so every character of a long passphrase counts. Only the bcrypt string is stored.
// Plain passwords are never logged, stored or returned by the API.

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { config } from "../config.js";

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

const prehash = (password) => crypto.createHash("sha256").update(String(password ?? ""), "utf8").digest("base64");

export async function hashPassword(password) {
  return bcrypt.hash(prehash(password), config.adminAccounts.bcryptRounds);
}

const BCRYPT_RE = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;
export const isPasswordHash = (value) => BCRYPT_RE.test(String(value || ""));

// Compared against when there is no account (or no usable hash), so a wrong email takes as
// long as a wrong password and response timing doesn't reveal which accounts exist.
let dummyHash = null;
async function dummy() {
  if (!dummyHash) dummyHash = await bcrypt.hash(prehash(crypto.randomBytes(16).toString("hex")), config.adminAccounts.bcryptRounds);
  return dummyHash;
}

export async function verifyPassword(password, hash) {
  if (!isPasswordHash(hash)) {
    await bcrypt.compare(prehash(password), await dummy());
    return false;
  }
  return bcrypt.compare(prehash(password), hash);
}

// Spends the same time as a real check, for sign-ins with an unknown email.
export async function burnPasswordCheck(password) {
  await bcrypt.compare(prehash(password), await dummy());
}

const COMMON = ["password", "passw0rd", "qwerty", "letmein", "welcome", "admin", "dovehealth", "dove health", "123456", "abcdef", "iloveyou", "changeme"];

// Returns field errors ({ newPassword: "..." }) or null when the password is acceptable.
// 12–128 characters, at least three of: lowercase, uppercase, digit, symbol; not built
// around a common word, the person's email or name; no long runs of one character.
export function passwordPolicyErrors(password, { email = "", name = "" } = {}) {
  const pw = String(password ?? "");
  const problem = (msg) => ({ newPassword: msg });
  if (pw.length < PASSWORD_MIN) return problem(`Use at least ${PASSWORD_MIN} characters.`);
  if (pw.length > PASSWORD_MAX) return problem(`Use at most ${PASSWORD_MAX} characters.`);
  if (pw.trim() !== pw) return problem("Don't start or end the password with a space.");
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(pw)).length;
  if (classes < 3) return problem("Use at least three of: lowercase letters, uppercase letters, numbers and symbols.");
  if (/(.)\1{3,}/.test(pw)) return problem("Don't repeat the same character more than three times in a row.");
  const lower = pw.toLowerCase();
  if (COMMON.some((w) => lower.includes(w))) return problem("Avoid common words such as “password” or “Dove Health”.");
  const local = String(email).toLowerCase().split("@")[0];
  if (local.length >= 4 && lower.includes(local)) return problem("Don't include your email address in the password.");
  for (const part of String(name).toLowerCase().split(/\s+/)) {
    if (part.length >= 4 && lower.includes(part)) return problem("Don't include your name in the password.");
  }
  return null;
}

// Temporary password: 4 groups of 5 characters from an unambiguous alphabet (no 0/O, 1/l/I),
// e.g. "Hq7Tm-c4Rkz-W9pXe-3vNaf" (~114 bits from crypto.randomInt). Always meets the policy.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
export function generateTemporaryPassword() {
  for (;;) {
    const chars = Array.from({ length: 20 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]);
    const pw = [0, 5, 10, 15].map((i) => chars.slice(i, i + 5).join("")).join("-");
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw) && !passwordPolicyErrors(pw)) return pw;
  }
}
