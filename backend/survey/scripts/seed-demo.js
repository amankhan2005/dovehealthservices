// DEVELOPMENT ONLY: fills a local database with sample recipients and
// responses so the dashboard can be reviewed. Refuses to run in production
// or against a non-local database unless --force-remote is passed.

import "dotenv/config";
import mongoose from "mongoose";
import { validateConfig } from "../config.js";
import { Question, Recipient, Response } from "../models/index.js";
import { ensureSurveyDefaults } from "../services/defaults.js";
import { createResponse } from "../services/responses.js";
import { emailIndex, encrypt } from "../lib/crypto.js";
import { maskEmail, maskPhone } from "../lib/mask.js";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed demo data in production.");
  process.exit(1);
}
const uri = process.env.MONGO_URI || "";
if (!/localhost|127\.0\.0\.1/.test(uri) && !process.argv.includes("--force-remote")) {
  console.error("Refusing to seed a non-local database. Pass --force-remote if you are sure.");
  process.exit(1);
}
const problems = validateConfig();
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}

const FIRST = ["Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Jamie", "Avery", "Quinn", "Drew", "Reese", "Sam", "Kendall", "Rowan", "Skyler", "Parker"];
const LAST = ["Smith", "Johnson", "Brown", "Davis", "Miller", "Wilson", "Moore", "Clark", "Lewis", "Walker", "Hall", "Young"];
const EMP_COMMENTS = [
  "My manager is supportive and listens when I raise issues.",
  "Workload has been heavy since we have been short staffed.",
  "Communication about schedule changes could be clearer.",
  "I would like more training opportunities for career growth.",
  "Great team, I feel respected and heard.",
  "Parking near the office is difficult.",
  "Updates from leadership arrive late or not at all.",
  "",
  "",
];
const CLIENT_COMMENTS = [
  "Staff were friendly and helpful every visit.",
  "Waiting time for appointments was too long.",
  "It was hard to reach anyone by phone.",
  "Very caring and professional team, thank you.",
  "Telehealth option made access much more convenient.",
  "",
  "",
];

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rating = (bias) => Math.max(1, Math.min(5, Math.round(bias + (Math.random() * 2.4 - 1.2))));

await mongoose.connect(uri);
await ensureSurveyDefaults();

let made = 0;
for (const type of ["employee", "client"]) {
  for (let i = 0; i < 14; i += 1) {
    const name = `${pick(FIRST)} ${pick(LAST)}`;
    const email = `${name.toLowerCase().replace(" ", ".")}${i}@example.com`;
    await Recipient.updateOne(
      { audience: type, emailHash: emailIndex(email) },
      {
        $setOnInsert: {
          audience: type,
          name,
          emailEnc: encrypt(email),
          emailHash: emailIndex(email),
          emailMasked: maskEmail(email),
          phoneEnc: encrypt(`+1410555${String(1000 + i)}`),
          phoneMasked: maskPhone(`+1410555${String(1000 + i)}`),
          tags: [pick(type === "employee" ? ["Clinical", "Administrative", "PRP"] : ["OMHC", "PRP", "Family counselling"])],
        },
      },
      { upsert: true }
    );
  }

  const questions = await Question.find({ surveyType: type, enabled: true }).lean();
  for (let d = 88; d >= 0; d -= 1) {
    const perDay = Math.random() < 0.35 ? 0 : Math.ceil(Math.random() * (type === "employee" ? 2 : 3));
    for (let k = 0; k < perDay; k += 1) {
      const bias = 3.2 + (88 - d) / 88; // gently improving over time
      const answers = questions.map((q) => {
        const base = { question: q._id, questionVersion: q.version, category: q.category, prompt: q.prompt, type: q.type };
        if (q.type === "rating") return { ...base, value: rating(bias) };
        if (q.type === "single_choice") {
          const o = pick(q.options);
          return { ...base, value: o.value, labels: [o.label] };
        }
        if (q.type === "multi_choice") {
          const o = [pick(q.options), pick(q.options)].filter((x, i, a) => a.indexOf(x) === i);
          return { ...base, value: o.map((x) => x.value), labels: o.map((x) => x.label) };
        }
        const text = pick(type === "employee" ? EMP_COMMENTS : CLIENT_COMMENTS);
        return text ? { ...base, value: text } : null;
      }).filter(Boolean);
      const name = `${pick(FIRST)} ${pick(LAST)}`;
      const r = await createResponse({
        surveyType: type,
        answers,
        comment: pick(type === "employee" ? EMP_COMMENTS : CLIENT_COMMENTS),
        name,
        email: `${name.toLowerCase().replace(" ", ".")}@example.com`,
      });
      const when = new Date(Date.now() - d * 86_400_000 - Math.random() * 36_000_000);
      await Response.updateOne({ _id: r._id }, { $set: { submittedAt: when } });
      made += 1;
    }
  }
}
console.log(`Seeded demo recipients and ${made} sample responses (development only).`);
await mongoose.disconnect();
