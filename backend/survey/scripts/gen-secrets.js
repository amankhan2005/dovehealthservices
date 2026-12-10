// Prints fresh secrets for the survey portal. Paste them into your .env or
// your hosting provider's secret settings — never commit them.
import crypto from "node:crypto";

console.log(`SURVEY_JWT_SECRET=${crypto.randomBytes(48).toString("base64url")}`);
console.log(`SURVEY_DATA_ENCRYPTION_KEY=${crypto.randomBytes(32).toString("base64")}`);
console.log(`SURVEY_DATA_HASH_KEY=${crypto.randomBytes(32).toString("base64")}`);
// Same value in Render AND Netlify (signed proxy for /api/survey/*).
console.log(`SURVEY_PROXY_SECRET=${crypto.randomBytes(32).toString("base64url")}`);
console.error("\nKeep SURVEY_DATA_ENCRYPTION_KEY safe and backed up: without it, stored contact details cannot be decrypted.");
