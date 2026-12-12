 import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema({

  name: {
    type: String,
    required: true,
    trim: true,
  },

  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },

  phone: {
    type: String,
    required: true,
    trim: true,
  },

  service: {
    type: String,
    trim: true,
  },

  date: {
    type: String,
  },

  message: {
    type: String,
    trim: true,
  },

  /* Follow-up status, managed in the Super Admin dashboard (Appointment Enquiries).
     A booking request is only an enquiry: "new" until staff act on it. Records saved
     before this field existed have no status and are treated as "new". */
  status: {
    type: String,
    enum: ["new", "contacted", "scheduled", "completed", "cancelled"],
    default: "new",
  },

  statusUpdatedAt: {
    type: Date,
    default: null,
  },

  statusUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },

  /* Preferred time of day ("morning" | "afternoon" | "evening"; "" = no preference). */
  time: {
    type: String,
    trim: true,
    default: "",
  },

  /* Which website form sent it: "book_appointment" (the Book an Appointment page) or
     "website_enquiry" (the home page "Request an appointment" card, POST /api/enquiry).
     Records saved before this field existed came from the Book an Appointment page. */
  source: {
    type: String,
    default: "book_appointment",
  },

  /* Copied from the old `enquiries` collection by survey/scripts/import-enquiries.js
     (original record id; its original createdAt is kept). */
  legacyEnquiryId: {
    type: mongoose.Schema.Types.ObjectId,
    default: undefined,
  },

  /* Duplicate-submission protection: a random key the booking form sends with each
     request. A retry with the same key returns the saved enquiry instead of a new one. */
  idempotencyKey: {
    type: String,
    default: undefined,
  },

  /* The customer's confirmation email. Never set from the request body.
     pending → sending → sent | failed | skipped (email delivery turned off).
     held = not sent because the enquiry is in Spam or waiting for review; marking it
     "Not spam" releases it (sent once). */
  confirmationEmail: {
    status: { type: String, enum: ["pending", "sending", "sent", "failed", "skipped", "held"] },
    attempts: { type: Number, default: 0 },
    lastAttemptAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    lastError: { type: String, default: "" },
    providerId: { type: String, default: "" },
  },

  /* Spam classification (survey/services/spamGuard.js). Never set from the request body.
     ok = Active Inquiries; review = Active Inquiries marked "Needs review";
     spam = the Spam section (kept until an admin deletes it; never removed automatically).
     source: "auto" (the server's checks / the import) or "admin" (changed in the dashboard).
     Records saved before this field existed count as "ok". Independent of Trash. */
  spam: {
    status: { type: String, enum: ["ok", "review", "spam"] },
    score: { type: Number, default: 0 },
    reasons: [{ _id: false, code: String, label: String }],
    source: { type: String, enum: ["auto", "admin"] },
    classifiedAt: { type: Date, default: null },
    classifiedBy: { type: mongoose.Schema.Types.ObjectId, default: null },
    note: { type: String, default: "" },
  },

  /* Anti-bot bookkeeping for new submissions: the form token's one-time id (replay check)
     and a keyed hash of the sender's IP address (burst check; the address isn't stored). */
  formNonce: {
    type: String,
    default: undefined,
  },

  clientHash: {
    type: String,
    default: undefined,
  },

  /* Trash (soft delete). Set only by the Super Admin dashboard. A trashed enquiry is
     removed permanently at purgeAt (deletedAt + 7 days) by MongoDB's TTL monitor and by
     the server's hourly cleanup; restoring clears both, so an earlier deletion can never
     remove a restored enquiry. */
  deletedAt: {
    type: Date,
    default: null,
  },

  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },

  purgeAt: {
    type: Date,
    default: null,
  },

  restoredAt: {
    type: Date,
    default: null,
  },

},
{
  timestamps: true,
});

appointmentSchema.index({ createdAt: -1 });
appointmentSchema.index({ status: 1, createdAt: -1 });
appointmentSchema.index({ deletedAt: 1, createdAt: -1 });
// Permanent removal 7 days after deletion (expireAfterSeconds 0 = at the purgeAt instant;
// documents without a purgeAt date are never touched).
appointmentSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });
appointmentSchema.index({ idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } });
appointmentSchema.index({ legacyEnquiryId: 1 }, { unique: true, partialFilterExpression: { legacyEnquiryId: { $type: "objectId" } } });
appointmentSchema.index({ "confirmationEmail.status": 1, createdAt: 1 });
appointmentSchema.index({ "spam.status": 1, deletedAt: 1, createdAt: -1 });
appointmentSchema.index({ email: 1, createdAt: -1 });
appointmentSchema.index({ formNonce: 1 }, { partialFilterExpression: { formNonce: { $type: "string" } } });
appointmentSchema.index({ clientHash: 1, createdAt: -1 }, { partialFilterExpression: { clientHash: { $type: "string" } } });

export const APPOINTMENT_STATUSES = ["new", "contacted", "scheduled", "completed", "cancelled"];
export const TRASH_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;

export default mongoose.models.Appointment || mongoose.model(
  "Appointment",
  appointmentSchema
);
