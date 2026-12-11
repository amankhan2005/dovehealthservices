import mongoose from "mongoose";

// A staff member who has signed in to the employee portal with a verified company
// Google account. Created on first sign-in; never created by hand. The Google
// subject ("sub") is the stable identity — an email address can be renamed.
const EmployeeAccountSchema = new mongoose.Schema(
  {
    googleSub: { type: String, required: true, unique: true, maxlength: 255 },
    // Name from the verified Google profile, shown on the dashboard and to Super Admins.
    name: { type: String, required: true, maxlength: 120 },
    // Company email: encrypted at rest; a masked copy for ordinary lists; keyed hash for look-up.
    emailEnc: { type: String, required: true, select: false },
    emailHash: { type: String, required: true, index: true },
    emailMasked: { type: String, required: true },
    domain: { type: String, required: true, maxlength: 253 },
    // A Super Admin can switch an account off (e.g. someone who has left): sign-in and
    // every employee API are refused, and its sessions end.
    active: { type: Boolean, default: true },
    firstLoginAt: { type: Date, default: Date.now },
    lastLoginAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: "survey_employee_accounts" }
);

export default mongoose.models.SurveyEmployeeAccount || mongoose.model("SurveyEmployeeAccount", EmployeeAccountSchema);
