import mongoose from "mongoose";

// One document per (employee, form): when that employee last submitted the form.
// The unique index makes "may this employee submit now?" an atomic claim on this
// document (services/employeeForms.js), so parallel requests, other browsers, signing
// out and back in, or calling the API directly can't create a second submission.
const EmployeeFormStateSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyEmployeeAccount", required: true },
    formKey: { type: String, required: true },
    lastSubmittedAt: { type: Date, default: null },
    submissionCount: { type: Number, default: 0 },
    // Marks an in-flight claim so a failed save can be rolled back precisely.
    claimId: { type: String, default: null },
  },
  { timestamps: true, collection: "survey_employee_form_states" }
);

EmployeeFormStateSchema.index({ employee: 1, formKey: 1 }, { unique: true });
EmployeeFormStateSchema.index({ formKey: 1, lastSubmittedAt: -1 });

export default mongoose.models.SurveyEmployeeFormState || mongoose.model("SurveyEmployeeFormState", EmployeeFormStateSchema);
