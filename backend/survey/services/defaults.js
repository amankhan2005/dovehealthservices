// Default survey wording and questions, taken from the proposal's example
// topics (sections 3 and 4). Administrators can edit all of this from the
// dashboard; these defaults are only inserted when nothing exists yet.
//
// NOTE FOR DOVE HEALTH REVIEW: privacy and sensitive-concern wording below is
// a draft and must be approved during discovery (proposal section 10).

import { Question, Survey } from "../models/index.js";

const CRISIS_LINE =
  "If you or someone else is in immediate danger, call 911. For a mental health crisis, call or text 988 (Suicide & Crisis Lifeline).";

export const DEFAULT_SURVEYS = {
  employee: {
    title: "Employee Feedback Survey",
    intro:
      "Your feedback helps us make Dove Health a better place to work. The survey takes about three minutes. Please answer honestly — there are no right or wrong answers.",
    privacyNotice:
      "Your answers are reviewed by authorized Dove Health HR staff to understand and improve the workplace. We ask for your name and email so HR can follow up if needed; contact details are stored encrypted and are masked in ordinary dashboard views. Please do not include medical or clinical information about yourself or any client in your answers.",
    sensitiveConcernsNotice:
      `This survey is not monitored in real time. To raise a sensitive or urgent concern — such as harassment, discrimination or a safety issue — please contact HR or your supervisor directly so it can be handled confidentially and promptly. ${CRISIS_LINE}`,
    thankYouMessage:
      "Thank you for taking the time to share your feedback. HR reviews every response, and your input helps shape how we support our team.",
    ratingLabels: ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"],
    // Employees respond only through their personal invitation link (no login).
    allowPublicResponses: false,
  },
  client: {
    // Public heading: clients must not see internal labels like "Client Feedback Survey".
    title: "We'd Love to Hear About Your Experience",
    intro:
      "Thank you for choosing Dove Health. Tell us about the services and support you have received — it takes about two minutes and helps us improve.",
    privacyNotice:
      "Your feedback is reviewed by authorized Dove Health staff to improve our services. It is not part of your clinical record and will not affect the care you receive. Please do not include medical details, diagnoses or treatment information. Your name and email are stored encrypted and are masked in ordinary dashboard views.",
    sensitiveConcernsNotice:
      `If you have an urgent concern about your care, please call our office at (410) 988-2335 during business hours rather than using this form. ${CRISIS_LINE}`,
    thankYouMessage:
      "Thank you for sharing your experience with us. Your feedback helps us improve the care and support we provide.",
    ratingLabels: ["Very poor", "Poor", "Fair", "Good", "Excellent"],
    // Clients can use the direct feedback link without an invitation.
    allowPublicResponses: true,
  },
};

const LEGACY_CLIENT_TITLE = "Client Feedback Survey";

const opt = (value, label) => ({ value, label });

export const DEFAULT_QUESTIONS = {
  employee: [
    {
      category: "Work environment",
      prompt: "How comfortable do you feel working at Dove Health?",
      type: "rating",
      ratingLabels: ["Very uncomfortable", "Uncomfortable", "Neutral", "Comfortable", "Very comfortable"],
    },
    {
      category: "Management & team",
      prompt: "Do you feel supported, respected and heard by your manager and team?",
      type: "rating",
      ratingLabels: ["Never", "Rarely", "Sometimes", "Usually", "Always"],
    },
    {
      category: "Workload & balance",
      prompt: "Is your workload manageable and is your work-life balance supported?",
      type: "rating",
      ratingLabels: ["Not at all", "Rarely", "Sometimes", "Mostly", "Always"],
    },
    {
      category: "Workload & balance",
      prompt: "How would you describe your workload right now?",
      type: "single_choice",
      options: [
        opt("too_light", "Too light"),
        opt("about_right", "About right"),
        opt("somewhat_heavy", "Somewhat heavy"),
        opt("too_heavy", "Too heavy"),
      ],
    },
    {
      category: "Communication",
      prompt: "Are expectations, updates and company information communicated clearly?",
      type: "rating",
      ratingLabels: ["Very unclear", "Unclear", "Neutral", "Clear", "Very clear"],
    },
    {
      category: "Workplace concerns",
      prompt: "Are there workplace challenges or improvements you would like to raise?",
      helpText: "Select any that apply.",
      type: "multi_choice",
      required: false,
      options: [
        opt("workload_staffing", "Workload or staffing"),
        opt("scheduling", "Scheduling"),
        opt("communication", "Communication"),
        opt("training", "Training & development"),
        opt("pay_benefits", "Pay & benefits"),
        opt("facilities", "Facilities & equipment"),
        opt("team_dynamics", "Team dynamics"),
        opt("management", "Management support"),
        opt("none", "No concerns at this time"),
      ],
    },
    {
      category: "Workplace concerns",
      prompt: "Tell us more about any challenge or improvement you selected.",
      helpText: "Please don't include client names or clinical details.",
      type: "text",
      required: false,
    },
  ],
  client: [
    {
      category: "Service quality",
      prompt: "How would you rate the quality of the services you received?",
      type: "rating",
      ratingLabels: ["Very poor", "Poor", "Fair", "Good", "Excellent"],
    },
    {
      category: "Staff & communication",
      prompt: "Were team members respectful, helpful and clear in their communication?",
      type: "rating",
      ratingLabels: ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"],
    },
    {
      category: "Access & support",
      prompt: "Was it convenient to access services and receive timely support?",
      type: "rating",
      ratingLabels: ["Very inconvenient", "Inconvenient", "Neutral", "Convenient", "Very convenient"],
    },
    {
      category: "Overall experience",
      prompt: "Did your experience meet your expectations?",
      type: "rating",
      ratingLabels: ["Far below", "Below", "Met", "Above", "Far above"],
    },
    {
      category: "Overall experience",
      prompt: "Would you recommend Dove Health to others?",
      type: "single_choice",
      options: [
        opt("definitely", "Yes, definitely"),
        opt("probably", "Probably"),
        opt("not_sure", "Not sure"),
        opt("probably_not", "Probably not"),
        opt("definitely_not", "Definitely not"),
      ],
    },
  ],
};

// Idempotent: creates missing survey definitions and, when a definition is
// first created, inserts its default question set.
export async function ensureSurveyDefaults() {
  // Earlier builds used the internal label as the client page heading. Replace it
  // only while it is still that untouched default; an admin's own title is kept.
  await Survey.updateOne({ type: "client", title: LEGACY_CLIENT_TITLE }, { $set: { title: DEFAULT_SURVEYS.client.title } });
  for (const [type, def] of Object.entries(DEFAULT_SURVEYS)) {
    // Atomic: when the web server and a worker start together, only the one that
    // actually created the survey definition inserts the defaults.
    const res = await Survey.updateOne({ type }, { $setOnInsert: { type, ...def } }, { upsert: true });
    if (res.upsertedCount === 1 && (await Question.countDocuments({ surveyType: type })) === 0) {
      await Question.insertMany(
        DEFAULT_QUESTIONS[type].map((q, i) => ({
          surveyType: type,
          required: true,
          helpText: "",
          options: [],
          ...q,
          order: (i + 1) * 10,
        }))
      );
    }
  }
}
