// Field-level encryption for contact details and invitation tokens.
//
// - encrypt/decrypt: AES-256-GCM, random 96-bit IV, output "v1:<iv>:<tag>:<ciphertext>" (base64url).
// - blindIndex: keyed HMAC-SHA256 of a normalised value, so we can look up and
//   de-duplicate by email without storing or decrypting the address.
// - token helpers: invitation tokens are random 256-bit values; only their
//   SHA-256 hash is used for lookup.

import crypto from "node:crypto";
import { config } from "../config.js";

let encKey;
let hashKey;

function keys() {
  if (!encKey) {
    encKey = Buffer.from(config.encryptionKey, "base64");
    hashKey = Buffer.from(config.hashKey, "base64");
    if (encKey.length !== 32 || hashKey.length !== 32) {
      throw new Error("Survey encryption keys are missing or invalid.");
    }
  }
  return { encKey, hashKey };
}

export function encrypt(plain) {
  if (plain === undefined || plain === null || plain === "") return "";
  const { encKey: key } = keys();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(String(plain), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64url"), tag.toString("base64url"), data.toString("base64url")].join(":");
}

export function decrypt(payload) {
  if (!payload) return "";
  const [version, iv, tag, data] = String(payload).split(":");
  if (version !== "v1" || !iv || !tag || data === undefined) {
    throw new Error("Unrecognised encrypted value.");
  }
  const { encKey: key } = keys();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}

export function normaliseEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function blindIndex(value) {
  if (!value) return "";
  const { hashKey: key } = keys();
  return crypto.createHmac("sha256", key).update(String(value)).digest("hex");
}

export function emailIndex(email) {
  return blindIndex(`email:${normaliseEmail(email)}`);
}

export function newToken() {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

export function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}
