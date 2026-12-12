// Employee portal → My Profile.
//
// The profile lives on the employee's own account record (EmployeeAccount.profile), found
// ONLY through the signed-in session — never through an id or email sent by the browser.
// The verified company email and Google identity are not editable. Date of birth is
// encrypted at rest.
//
// Photos: stored in MongoDB GridFS (bucket "survey_employee_photos": binary chunks, never
// base64 in a document) and served only to the signed-in owner through the API. The
// website's disk uploads (backend/uploads) are not used: on Render they are lost on every
// deploy (SECURITY.md §5) and are served publicly. The file's own bytes decide its type
// (JPEG, PNG or WebP only — never SVG or anything a browser could run); embedded metadata
// such as EXIF/GPS location is removed before storing.

import mongoose from "mongoose";
import { GridFSBucket } from "mongodb";
import { z } from "zod";
import { EmployeeAccount } from "../models/index.js";
import { decrypt, encrypt } from "../lib/crypto.js";
import { cleanText, HttpError } from "../lib/http.js";

export const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const BUCKET = "survey_employee_photos";

const bucket = () => new GridFSBucket(mongoose.connection.db, { bucketName: BUCKET });

// ---------------------------------------------------------------- validation

const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u;
// LinkedIn profile or company page, https only, on linkedin.com (any country subdomain).
const LINKEDIN_RE = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/(in|pub|company)\/[A-Za-z0-9\-_%.]{2,100}\/?(\?[^\s#]*)?$/;

function validDob(value, today = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "Enter the date as YYYY-MM-DD.";
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return "That date doesn't exist.";
  if (date > today) return "Date of birth can't be in the future.";
  const age = (today - date) / (365.2425 * 86_400_000);
  if (age < 14) return "Please check the date of birth (employees must be at least 14).";
  if (age > 110) return "Please check the date of birth.";
  return null;
}

const text = (max, label) =>
  z
    .string({ error: `${label} must be text.` })
    .max(max, `${label} must be ${max} characters or fewer.`)
    .transform((v) => cleanText(v, max));

// Exactly these fields; anything else — email, Google id, employee id — is refused.
export const profileSchema = z
  .object({
    firstName: text(60, "First name").refine((v) => v.length >= 1, "Enter your first name.").refine((v) => NAME_RE.test(v), "Use letters only in your first name."),
    lastName: text(60, "Last name").refine((v) => v.length >= 1, "Enter your last name.").refine((v) => NAME_RE.test(v), "Use letters only in your last name."),
    dateOfBirth: z
      .string()
      .trim()
      .optional()
      .default("")
      .superRefine((v, ctx) => {
        const problem = v ? validDob(v) : null;
        if (problem) ctx.addIssue({ code: "custom", message: problem });
      }),
    designation: text(100, "Designation").optional().default(""),
    about: text(1000, "About me").optional().default(""),
    linkedinUrl: z
      .string()
      .trim()
      .max(300, "That link is too long.")
      .optional()
      .default("")
      .refine((v) => !v || LINKEDIN_RE.test(v), "Enter a LinkedIn profile link, e.g. https://www.linkedin.com/in/your-name"),
  })
  .strict();

// ---------------------------------------------------------------- views

function splitName(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] || "", last: parts.slice(1).join(" ") };
}

export const photoUrl = (account) =>
  account.profile?.photo?.fileId ? `/api/survey/employee/profile/photo?v=${new Date(account.profile.photo.updatedAt || 0).getTime()}` : null;

// First name from the verified Google identity (given_name saved at sign-in), never from
// the employee's own profile edits. Used for the "Welcome, <name>!" greeting.
export function googleFirstName(account) {
  return account.googleGivenName || splitName(account.name).first;
}

export function displayName(account) {
  const p = account.profile || {};
  return [p.firstName, p.lastName].filter(Boolean).join(" ") || account.name;
}

// The employee's own profile. `account` must include +emailEnc +profileDobEnc.
export function profileView(account) {
  const p = account.profile || {};
  const fallback = splitName(account.name);
  return {
    email: decrypt(account.emailEnc), // verified by Google; read-only
    emailVerified: true,
    googleName: account.name,
    firstName: p.firstName || account.googleGivenName || fallback.first,
    lastName: p.lastName || account.googleFamilyName || fallback.last,
    dateOfBirth: account.profileDobEnc ? decrypt(account.profileDobEnc) : "",
    designation: p.designation || "",
    about: p.about || "",
    linkedinUrl: p.linkedinUrl || "",
    photoUrl: photoUrl(account),
    displayName: displayName(account),
    updatedAt: p.updatedAt || null,
  };
}

export async function loadOwnAccount(employeeId) {
  return EmployeeAccount.findById(employeeId).select("+emailEnc +profileDobEnc");
}

export async function updateProfile(employeeId, data) {
  const account = await loadOwnAccount(employeeId);
  if (!account) throw new HttpError(404, "Profile not found.");
  account.profile.firstName = data.firstName;
  account.profile.lastName = data.lastName;
  account.profile.designation = data.designation;
  account.profile.about = data.about;
  account.profile.linkedinUrl = data.linkedinUrl;
  account.profile.updatedAt = new Date();
  account.profileDobEnc = data.dateOfBirth ? encrypt(data.dateOfBirth) : "";
  await account.save();
  return account;
}

// ---------------------------------------------------------------- images

export function detectImage(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

const bad = () => new HttpError(400, "That file isn't a valid JPEG, PNG or WebP image.", { code: "INVALID_IMAGE" });

// JPEG: keep the image data, drop APP1–APP15 (EXIF, XMP, GPS…) and comment segments.
function stripJpeg(buf) {
  const out = [buf.subarray(0, 2)];
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) throw bad();
    const marker = buf[i + 1];
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      out.push(buf.subarray(i, i + 2));
      i += 2;
      continue;
    }
    if (marker === 0xda) {
      out.push(buf.subarray(i)); // start of scan: the rest is image data
      return Buffer.concat(out);
    }
    if (i + 4 > buf.length) throw bad();
    const len = buf.readUInt16BE(i + 2);
    if (len < 2 || i + 2 + len > buf.length) throw bad();
    const drop = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!drop) out.push(buf.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  throw bad();
}

// PNG: walk the chunks, drop text/EXIF/time ancillary chunks.
function stripPng(buf) {
  const out = [buf.subarray(0, 8)];
  let i = 8;
  let sawEnd = false;
  while (i + 12 <= buf.length) {
    const len = buf.readUInt32BE(i);
    const type = buf.toString("ascii", i + 4, i + 8);
    const end = i + 12 + len;
    if (end > buf.length || !/^[A-Za-z]{4}$/.test(type)) throw bad();
    if (!["tEXt", "zTXt", "iTXt", "eXIf", "tIME"].includes(type)) out.push(buf.subarray(i, end));
    i = end;
    if (type === "IEND") {
      sawEnd = true;
      break;
    }
  }
  if (!sawEnd) throw bad();
  return Buffer.concat(out);
}

// WebP: drop EXIF and XMP chunks and fix the RIFF size.
function stripWebp(buf) {
  const chunks = [];
  let i = 12;
  while (i + 8 <= buf.length) {
    const type = buf.toString("ascii", i, i + 4);
    const len = buf.readUInt32LE(i + 4);
    const end = i + 8 + len + (len % 2);
    if (end > buf.length + 1) throw bad();
    if (type === "VP8X" && len >= 10) {
      // Extended header: clear its "EXIF present" (0x08) and "XMP present" (0x04) flags.
      const vp8x = Buffer.from(buf.subarray(i, Math.min(end, buf.length)));
      vp8x[8] &= ~0x0c;
      chunks.push(vp8x);
    } else if (type !== "EXIF" && type !== "XMP ") chunks.push(buf.subarray(i, Math.min(end, buf.length)));
    i = end;
  }
  const body = Buffer.concat(chunks);
  const header = Buffer.alloc(12);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(body.length + 4, 4);
  header.write("WEBP", 8, "ascii");
  return Buffer.concat([header, body]);
}

export function cleanImage(buf) {
  const type = detectImage(buf);
  if (!type) throw bad();
  const cleaned = type === "image/jpeg" ? stripJpeg(buf) : type === "image/png" ? stripPng(buf) : stripWebp(buf);
  return { type, data: cleaned };
}

export async function savePhoto(employeeId, upload) {
  if (!upload?.buffer?.length) throw new HttpError(400, "Choose a photo to upload.", { code: "NO_FILE" });
  if (upload.buffer.length > PHOTO_MAX_BYTES) throw new HttpError(413, "Photos must be 2 MB or smaller.", { code: "PHOTO_TOO_LARGE" });
  const { type, data } = cleanImage(upload.buffer);
  const account = await loadOwnAccount(employeeId);
  if (!account) throw new HttpError(404, "Profile not found.");

  const fileId = await new Promise((resolve, reject) => {
    const stream = bucket().openUploadStream(`employee-${employeeId}`, { metadata: { employee: account._id, contentType: type } });
    stream.once("error", reject);
    stream.once("finish", () => resolve(stream.id));
    stream.end(data);
  });

  const previous = account.profile.photo?.fileId || null;
  account.profile.photo = { fileId, contentType: type, size: data.length, updatedAt: new Date() };
  await account.save();
  if (previous) await bucket().delete(previous).catch(() => {});
  return account;
}

export async function removePhoto(employeeId) {
  const account = await loadOwnAccount(employeeId);
  if (!account) throw new HttpError(404, "Profile not found.");
  const previous = account.profile.photo?.fileId || null;
  account.profile.photo = { fileId: null, contentType: "", size: 0, updatedAt: null };
  await account.save();
  if (previous) await bucket().delete(previous).catch(() => {});
  return account;
}

// The signed-in employee's own photo, or null. The file must belong to this account.
export async function openOwnPhoto(employeeId) {
  const account = await EmployeeAccount.findById(employeeId).select("profile.photo").lean();
  const fileId = account?.profile?.photo?.fileId;
  if (!fileId) return null;
  const [file] = await bucket().find({ _id: fileId, "metadata.employee": account._id }).limit(1).toArray();
  if (!file || !PHOTO_TYPES.includes(file.metadata?.contentType)) return null;
  return { file, stream: bucket().openDownloadStream(file._id) };
}
