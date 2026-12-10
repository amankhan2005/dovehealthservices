import mongoose from "mongoose";
import { SURVEY_TYPES } from "./Survey.js";

export const QUESTION_TYPES = ["rating", "single_choice", "multi_choice", "text"];

const OptionSchema = new mongoose.Schema(
  {
    value: { type: String, required: true, maxlength: 80 },
    label: { type: String, required: true, maxlength: 200 },
  },
  { _id: false }
);

// Editing a question bumps its version. Every response stores a snapshot of
// the wording, type and option labels it was answered with, so editing or
// disabling a question never changes historical responses.
const QuestionSchema = new mongoose.Schema(
  {
    surveyType: { type: String, enum: SURVEY_TYPES, required: true },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    prompt: { type: String, required: true, trim: true, maxlength: 500 },
    helpText: { type: String, default: "", trim: true, maxlength: 500 },
    type: { type: String, enum: QUESTION_TYPES, required: true },
    options: { type: [OptionSchema], default: [] },
    // Optional override of the survey-level rating labels (5 entries).
    ratingLabels: { type: [String], default: undefined },
    required: { type: Boolean, default: true },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    version: { type: Number, default: 1 },
    archivedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser" },
  },
  { timestamps: true, collection: "survey_questions" }
);

QuestionSchema.index({ surveyType: 1, archivedAt: 1, order: 1 });

export default mongoose.models.SurveyQuestion || mongoose.model("SurveyQuestion", QuestionSchema);
