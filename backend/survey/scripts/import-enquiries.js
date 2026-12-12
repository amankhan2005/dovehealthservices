// Copies requests from the home page form's old `enquiries` collection into
// `appointments`, so they appear in the dashboard, and classifies each one:
// likely genuine → Active Inquiries, likely spam → Spam, uncertain → Active marked
// "Needs review". Nothing is excluded or deleted.
//
//   npm run appointments:import-enquiries                    dry run: report only, changes nothing
//   npm run appointments:import-enquiries -- --apply         copy them
//   npm run appointments:import-enquiries -- --bookings      dry run: classify bookings saved
//                                                            before spam protection existed
//   npm run appointments:import-enquiries -- --bookings --apply
//
// Non-destructive and repeatable: the old records are never changed or deleted; each is copied
// once (keyed by its original id, also protected by a unique index), with its original details
// and its original received time (createdAt, or the creation time recorded in its MongoDB id
// if createdAt is missing). The requested appointment date is never used as the received
// date. No emails are sent. --bookings only adds a spam classification to bookings that have
// none (it never overrides an admin's decision and never changes other fields).
// Run against production only with the owner's approval.

import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import { classifyHistorical } from "../services/spamGuard.js";

const receivedOf = (d) => (d.createdAt instanceof Date && !Number.isNaN(+d.createdAt) ? d.createdAt : d._id.getTimestamp());
const str = (v) => (typeof v === "string" ? v.trim() : v === undefined || v === null ? "" : String(v).trim());
const histRow = (d, key) => ({ key, name: str(d.name), email: str(d.email).toLowerCase(), phone: str(d.phone), message: str(d.message), received: receivedOf(d) });

function tally(rows) {
  return {
    spam: rows.filter((r) => r.classification.status === "spam").length,
    review: rows.filter((r) => r.classification.status === "review").length,
    genuine: rows.filter((r) => r.classification.status === "ok").length,
  };
}

export async function importLegacyEnquiries({ apply = false, now = new Date() } = {}) {
  const db = mongoose.connection.db;
  const legacy = await db.collection("enquiries").find({}).sort({ _id: 1 }).toArray();
  const appointments = db.collection("appointments");
  const existingCopies = new Set(
    (await appointments.find({ legacyEnquiryId: { $in: legacy.map((e) => e._id) } }, { projection: { legacyEnquiryId: 1 } }).toArray()).map((a) => String(a.legacyEnquiryId))
  );
  // Timing checks look at the bookings too (the automated submissions used both forms).
  const bookings = await appointments.find({ legacyEnquiryId: { $exists: false } }, { projection: { name: 1, email: 1, phone: 1, message: 1, createdAt: 1 } }).toArray();
  const classes = classifyHistorical(
    legacy.map((e) => histRow(e, String(e._id))),
    bookings.map((b) => histRow(b, `booking:${b._id}`))
  );

  const rows = [];
  const incomplete = [];
  let copied = 0;
  let already = 0;
  for (const e of legacy) {
    const id = String(e._id);
    const classification = classes.get(id);
    const missing = ["name", "email", "phone", "message"].filter((k) => !str(e[k]));
    if (missing.length) incomplete.push({ id, missing });
    const row = { id, received: receivedOf(e), receivedFromId: !(e.createdAt instanceof Date), classification, alreadyCopied: existingCopies.has(id) };
    rows.push(row);
    if (row.alreadyCopied) {
      already += 1;
      continue;
    }
    if (!apply) {
      copied += 1;
      continue;
    }
    const received = row.received;
    const r = await appointments.updateOne(
      { legacyEnquiryId: e._id },
      {
        $setOnInsert: {
          name: str(e.name),
          email: str(e.email).toLowerCase(),
          phone: str(e.phone),
          message: str(e.message),
          service: "",
          date: "",
          time: "",
          status: "new",
          source: "website_enquiry",
          legacyEnquiryId: e._id,
          spam: { ...classification, source: "auto", classifiedAt: now, classifiedBy: null, note: "" },
          deletedAt: null,
          purgeAt: null,
          createdAt: received,
          updatedAt: received,
        },
      },
      { upsert: true }
    );
    if (r.upsertedCount) copied += 1;
    else already += 1;
  }
  const toCopy = rows.filter((r) => !r.alreadyCopied);
  return { found: legacy.length, copied, alreadyCopied: already, applied: apply, incomplete, classification: tally(toCopy), rows };
}

// Bookings saved before spam protection have no classification; this adds one (dry run by
// default). Only `spam` is set, only where it is missing, never over an admin's decision.
export async function classifyExistingBookings({ apply = false, now = new Date() } = {}) {
  const appointments = mongoose.connection.db.collection("appointments");
  const all = await appointments.find({}, { projection: { name: 1, email: 1, phone: 1, message: 1, createdAt: 1, spam: 1, legacyEnquiryId: 1 } }).toArray();
  const targets = all.filter((a) => !a.spam?.status && !a.legacyEnquiryId);
  const others = all.filter((a) => !targets.includes(a));
  const legacy = await mongoose.connection.db.collection("enquiries").find({}, { projection: { name: 1, email: 1, phone: 1, message: 1, createdAt: 1 } }).toArray();
  const classes = classifyHistorical(
    targets.map((a) => histRow(a, String(a._id))),
    [...others.map((a) => histRow(a, `other:${a._id}`)), ...legacy.filter((e) => !others.some((o) => String(o.legacyEnquiryId) === String(e._id))).map((e) => histRow(e, `enquiry:${e._id}`))]
  );
  const rows = targets.map((a) => ({ id: String(a._id), received: receivedOf(a), classification: classes.get(String(a._id)) }));
  let updated = 0;
  if (apply) {
    for (const r of rows) {
      const res = await appointments.updateOne(
        { _id: new mongoose.Types.ObjectId(r.id), "spam.status": { $exists: false } },
        { $set: { spam: { ...r.classification, source: "auto", classifiedAt: now, classifiedBy: null, note: "" } } }
      );
      updated += res.modifiedCount;
    }
  }
  return { checked: rows.length, updated, applied: apply, classification: tally(rows), rows };
}

const day = (d) => d.toISOString().replace("T", " ").slice(0, 16) + " UTC";

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: dotenv } = await import("dotenv");
  dotenv.config({ quiet: true });
  const apply = process.argv.includes("--apply");
  const bookings = process.argv.includes("--bookings");
  // Read-only connection settings for the dry run: no automatic index/collection creation.
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 15_000, autoIndex: false, autoCreate: false });
  const dbName = mongoose.connection.db.databaseName;
  const verb = apply ? "" : "would be ";
  if (bookings) {
    const r = await classifyExistingBookings({ apply });
    console.log(`[classify-bookings] database "${dbName}": ${r.checked} booking(s) without a spam classification.`);
    console.log(`  ${verb}classified: spam ${r.classification.spam}, needs review ${r.classification.review}, genuine ${r.classification.genuine}${apply ? `; updated ${r.updated}` : ""}`);
    for (const x of r.rows.filter((x) => x.classification.status !== "ok")) console.log(`  ${x.id}  ${day(x.received)}  ${x.classification.status.padEnd(6)} ${x.classification.score}  ${x.classification.reasons.map((y) => y.code).join(", ")}`);
  } else {
    const r = await importLegacyEnquiries({ apply });
    console.log(`[import-enquiries] database "${dbName}": ${r.found} old enquiries; ${apply ? "copied" : "would copy"} ${r.copied}; already copied ${r.alreadyCopied}.`);
    console.log(`  ${verb}classified (of those not yet copied): spam ${r.classification.spam}, needs review ${r.classification.review}, genuine ${r.classification.genuine}`);
    console.log(`  incomplete records: ${r.incomplete.length}${r.incomplete.length ? " — " + r.incomplete.map((x) => `${x.id} (missing ${x.missing.join("/")})`).join("; ") : ""}`);
    for (const x of r.rows) console.log(`  ${x.id}  ${day(x.received)}${x.receivedFromId ? "*" : " "} ${x.alreadyCopied ? "copied " : ""}${x.classification.status.padEnd(6)} ${String(x.classification.score).padEnd(3)} ${x.classification.reasons.map((y) => y.code).join(", ")}`);
    if (!apply) console.log("  Dry run — nothing was changed. Re-run with --apply to copy.");
  }
  await mongoose.disconnect();
}
