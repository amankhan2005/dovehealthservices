import mongoose from "mongoose";

export const SURVEY_TYPES = ["employee", "client"];

// One definition per audience. Holds the wording around the questions.
const SurveySchema = new mongoose.Schema(
  {
    type: { type: String, enum: SURVEY_TYPES, required: true, unique: true },
    title: { type: String, required: true, maxlength: 160 },
    intro: { type: String, default: "", maxlength: 2000 },
    privacyNotice: { type: String, default: "", maxlength: 4000 },
    sensitiveConcernsNotice: { type: String, default: "", maxlength: 2000 },
    thankYouMessage: { type: String, default: "", maxlength: 2000 },
    // When false, the survey only accepts responses that arrive through an invitation link.
    allowPublicResponses: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
    // Labels for the 1–5 scale, lowest first.
    ratingLabels: {
      type: [String],
      default: ["Very poor", "Poor", "Fair", "Good", "Excellent"],
      validate: (v) => Array.isArray(v) && v.length === 5,
    },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "SurveyAdminUser" },
  },
  { timestamps: true, collection: "survey_definitions" }
);

export default mongoose.models.SurveyDefinition || mongoose.model("SurveyDefinition", SurveySchema);
