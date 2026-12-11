import mongoose from "mongoose";

// History: one record per employee portal submission, linking the verified employee,
// the form and the stored survey response. Never overwritten when a new cycle opens.
const EmployeeSubmissionSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyEmployeeAccount", required: true },
    formKey: { type: String, required: true },
    formName: { type: String, required: true, maxlength: 120 },
    response: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyResponse", required: true, unique: true },
    submittedAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "survey_employee_submissions" }
);

EmployeeSubmissionSchema.index({ employee: 1, submittedAt: -1 });
EmployeeSubmissionSchema.index({ formKey: 1, submittedAt: -1 });

export default mongoose.models.SurveyEmployeeSubmission || mongoose.model("SurveyEmployeeSubmission", EmployeeSubmissionSchema);
