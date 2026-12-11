import mongoose from "mongoose";
import { SURVEY_TYPES } from "./Survey.js";
import { QUESTION_TYPES } from "./Question.js";

const AnswerSchema = new mongoose.Schema(
  {
    question: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyQuestion", required: true },
    // Snapshot of the question at submission time.
    questionVersion: { type: Number, required: true },
    category: { type: String, required: true },
    prompt: { type: String, required: true },
    type: { type: String, enum: QUESTION_TYPES, required: true },
    // rating → Number 1–5; single_choice → String; multi_choice → [String]; text → String
    value: { type: mongoose.Schema.Types.Mixed },
    // Human-readable labels for choice values, captured at submission time.
    labels: { type: [String], default: undefined },
  },
  { _id: false }
);

const ResponseSchema = new mongoose.Schema(
  {
    surveyType: { type: String, enum: SURVEY_TYPES, required: true },
    answers: { type: [AnswerSchema], default: [] },
    comment: { type: String, default: "", maxlength: 4000 },

    respondentName: { type: String, required: true, maxlength: 120 },
    // Contact details: encrypted at rest; a masked copy is kept for ordinary lists.
    emailEnc: { type: String, required: true, select: false },
    emailHash: { type: String, required: true },
    emailMasked: { type: String, required: true },

    // Pre-computed for analytics: mean of rating answers in this response.
    ratingAverage: { type: Number, default: null },
    ratingCount: { type: Number, default: 0 },

    // employee_portal: submitted by a signed-in employee (verified Google identity).
    source: { type: String, enum: ["invitation", "public", "employee_portal"], default: "public" },
    employeeAccount: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyEmployeeAccount", default: null },
    invitation: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyInvitation", default: null },
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyCampaign", default: null },
    run: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyCampaignRun", default: null },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: "survey_responses" }
);

ResponseSchema.index({ surveyType: 1, submittedAt: -1 });
ResponseSchema.index({ "answers.question": 1 });
ResponseSchema.index({ emailHash: 1 });
ResponseSchema.index({ employeeAccount: 1, submittedAt: -1 }, { partialFilterExpression: { employeeAccount: { $type: "objectId" } } });
ResponseSchema.index(
  { invitation: 1 },
  { unique: true, partialFilterExpression: { invitation: { $type: "objectId" } } }
);

export default mongoose.models.SurveyResponse || mongoose.model("SurveyResponse", ResponseSchema);
