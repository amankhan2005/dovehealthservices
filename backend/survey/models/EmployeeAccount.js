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
    // Names as Google reports them (refreshed at each sign-in): the defaults for My Profile.
    googleGivenName: { type: String, default: "", maxlength: 60 },
    googleFamilyName: { type: String, default: "", maxlength: 60 },
    // My Profile — maintained by the employee. The company email and the Google identity are
    // never part of it and can't be changed here. Date of birth is encrypted at rest.
    profile: {
      firstName: { type: String, default: "", maxlength: 60 },
      lastName: { type: String, default: "", maxlength: 60 },
      designation: { type: String, default: "", maxlength: 100 },
      about: { type: String, default: "", maxlength: 1000 },
      linkedinUrl: { type: String, default: "", maxlength: 300 },
      // The photo itself is a GridFS file (bucket "survey_employee_photos"), never base64 here.
      photo: {
        fileId: { type: mongoose.Schema.Types.ObjectId, default: null },
        contentType: { type: String, default: "" },
        size: { type: Number, default: 0 },
        updatedAt: { type: Date, default: null },
      },
      updatedAt: { type: Date, default: null },
    },
    profileDobEnc: { type: String, default: "", select: false },
  },
  { timestamps: true, collection: "survey_employee_accounts" }
);

export default mongoose.models.SurveyEmployeeAccount || mongoose.model("SurveyEmployeeAccount", EmployeeAccountSchema);
