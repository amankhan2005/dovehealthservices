// Brute-force protection for Admin Panel sign-in that doesn't lock out a whole office.
//
// Every failed sign-in (wrong password, or an email with no account) is counted under three
// keys, each in a sliding window (config.loginThrottle):
//   pair     this IP + this email     a guesser at one account from one network
//   account  this email, any IP       one account guessed from many networks
//   ip       this IP, any email       password spraying from one network
// Reaching a key's limit blocks sign-in for that key; each further lock of the same key lasts
// twice as long as the last, up to a cap. Attempts made while blocked aren't checked or counted.
//
// So colleagues behind one office IP are unaffected by each other's typos (each has their own
// pair key; the IP limit is far above normal use), and an attacker on another network can't lock
// a real user out (their failures land on their own pair key, which blocks first; the account
// limit is much higher). Unknown emails are counted exactly like real ones, so the answer
// (always the same generic message) never reveals whether an account exists.
//
// A correct password clears that pair and the account's count. A completed password reset,
// a temporary password from a Super Admin, or the break-glass CLI clears every key for the
// account. Keys are HMACs: no email or IP address is stored. Counts live in MongoDB, so all
// API instances share them and a restart doesn't reset them.
import crypto from "node:crypto";
import { ipKeyGenerator } from "express-rate-limit";
import { config } from "../config.js";
import AdminLoginThrottle from "../models/AdminLoginThrottle.js";

export const THROTTLED_MESSAGE = "Too many sign-in attempts. Wait a few minutes and try again, or use “Forgot password?”.";
const KEEP_MS = 24 * 3600_000; // a key with no activity for a day is deleted (TTL index)

const hmac = (value) => crypto.createHmac("sha256", config.jwtSecret).update(value).digest("base64url").slice(0, 32);
// IPv6 visitors are grouped by /56 network, so rotating addresses inside one network doesn't help.
const ipKey = (ip) => {
  try {
    return ipKeyGenerator(String(ip || "unknown"));
  } catch {
    return String(ip || "unknown");
  }
};

export function throttleKeys(email, ip) {
  const e = String(email || "").trim().toLowerCase();
  const network = ipKey(ip);
  const account = `a:${hmac(`account\n${e}`)}`;
  return { account, pair: `p:${hmac(`pair\n${network}\n${e}`)}`, ip: `i:${hmac(`ip\n${network}`)}` };
}

function rules() {
  const c = config.loginThrottle;
  return {
    pair: { limit: c.pairLimit, baseMs: c.pairLockMinutes * 60_000, maxMs: c.pairLockMaxMinutes * 60_000 },
    account: { limit: c.accountLimit, baseMs: c.accountLockMinutes * 60_000, maxMs: c.accountLockMaxMinutes * 60_000 },
    ip: { limit: c.ipLimit, baseMs: c.ipLockMinutes * 60_000, maxMs: c.ipLockMaxMinutes * 60_000 },
  };
}

// Is sign-in blocked for this email from this IP? → null, or { scope, retryAfterSeconds }.
export async function loginBlocked({ email, ip, now = new Date() }) {
  const keys = throttleKeys(email, ip);
  const docs = await AdminLoginThrottle.find({ key: { $in: Object.values(keys) }, lockedUntil: { $gt: now } }).lean();
  if (!docs.length) return null;
  const longest = docs.reduce((a, d) => (d.lockedUntil > a.lockedUntil ? d : a));
  const scope = Object.keys(keys).find((k) => keys[k] === longest.key);
  return { scope, retryAfterSeconds: Math.max(1, Math.ceil((longest.lockedUntil - now) / 1000)) };
}

async function countFailure(key, rule, { account, now }) {
  const windowStart = new Date(now.getTime() - config.loginThrottle.windowMinutes * 60_000);
  const expiresAt = new Date(now.getTime() + KEEP_MS);
  // Within the current window: one more failure.
  let doc = await AdminLoginThrottle.findOneAndUpdate(
    { key, windowStartedAt: { $gte: windowStart } },
    { $inc: { failures: 1 }, $set: { expiresAt } },
    { new: true }
  ).lean();
  if (!doc) {
    // No key yet, or its window has passed: start a new window (lock history is kept).
    try {
      doc = await AdminLoginThrottle.findOneAndUpdate(
        { key },
        { $set: { failures: 1, windowStartedAt: now, expiresAt }, $setOnInsert: { account, locks: 0, lockedUntil: null } },
        { new: true, upsert: true }
      ).lean();
    } catch (err) {
      if (err?.code !== 11000) throw err;
      return countFailure(key, rule, { account, now }); // a parallel request created it first
    }
  }
  if (doc.failures < rule.limit) return false;
  // Limit reached: lock (only one of any parallel requests does), twice as long as last time.
  const lockMs = Math.min(rule.maxMs, rule.baseMs * 2 ** (doc.locks || 0));
  const locked = await AdminLoginThrottle.updateOne(
    { key, failures: { $gte: rule.limit } },
    { $set: { failures: 0, windowStartedAt: null, lockedUntil: new Date(now.getTime() + lockMs), expiresAt: new Date(now.getTime() + lockMs + KEEP_MS) }, $inc: { locks: 1 } }
  );
  return locked.modifiedCount === 1;
}

// Counts one failed sign-in. Returns the scopes that became locked by it (usually none).
export async function recordLoginFailure({ email, ip, now = new Date() }) {
  const keys = throttleKeys(email, ip);
  const r = rules();
  const lockedNow = [];
  for (const scope of ["pair", "account", "ip"]) {
    if (await countFailure(keys[scope], r[scope], { account: scope === "pair" ? keys.account : "", now })) lockedNow.push(scope);
  }
  return lockedNow;
}

// The password was right: forget this pair's and this account's failures.
export async function clearLoginFailures({ email, ip }) {
  const keys = throttleKeys(email, ip);
  await AdminLoginThrottle.deleteMany({ key: { $in: [keys.pair, keys.account] } });
}

// The account's owner proved who they are another way (password reset, new temporary
// password): lift every block on the account, from any network.
export async function clearLoginThrottle(email) {
  const { account } = throttleKeys(email, "");
  return AdminLoginThrottle.deleteMany({ $or: [{ key: account }, { account }] });
}
