import mongoose from "mongoose";

export const FORM_RECURRENCE = ["recurring", "once"];
export const FORM_KINDS = ["survey", "form"];
export const FORM_ELIGIBILITY = ["all_employees"];
// Where a form's questions come from. "employee" = the Employee Survey questions managed
// on the dashboard's Questions page. New question sets are added here as forms are built.
export const QUESTION_SETS = ["employee"];

// A survey or form offered on the employee dashboard. Each has its own wording,
// question set, on/off switch, schedule and submission rule; responses are kept per
// submission (EmployeeSubmission + the survey response it points to).
const EmployeeFormSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, match: /^[a-z0-9][a-z0-9-]{1,48}$/ },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    kind: { type: String, enum: FORM_KINDS, default: "survey" },
    questionSet: { type: String, enum: QUESTION_SETS, required: true },
    active: { type: Boolean, default: true },
    // recurring → once per `cooldownDays` (counted in whole calendar days); once → a single submission.
    recurrence: { type: String, enum: FORM_RECURRENCE, default: "recurring" },
    cooldownDays: { type: Number, min: 1, max: 365, default: 15 },
    // Optional availability window.
    opensAt: { type: Date, default: null },
    closesAt: { type: Date, default: null },
    eligibility: { type: String, enum: FORM_ELIGIBILITY, default: "all_employees" },
    order: { type: Number, default: 0 },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser", default: null },
  },
  { timestamps: true, collection: "survey_employee_forms" }
);

export default mongoose.models.SurveyEmployeeForm || mongoose.model("SurveyEmployeeForm", EmployeeFormSchema);
