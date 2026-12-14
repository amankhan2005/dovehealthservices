// Loads backend/.env for the admin scripts (seed-super-admin.js, remove-old-super-admin.js,
// reset-admin-password.js, reset-admin-2fa.js): the same file the API's server.js loads with
// dotenv when it is started from backend/. Import it FIRST in a script, before anything that
// reads process.env (ES module imports run before the script's own code, and survey/config.js
// reads the environment when it is imported).
//
// - The path is resolved from this file, so it doesn't matter which directory you run from.
// - Variables already set in the environment win (Render's environment, MONGO_URI=… npm run …);
//   the file only fills in what is missing. No file (as on Render) is fine.
// - Only when one of these scripts is the program being run: a test that imports a script's
//   functions must never pick up the developer's real .env.
// - Prints nothing.

import dotenv from "dotenv";
import { realpathSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const BACKEND_ENV_FILE = fileURLToPath(new URL("../../.env", import.meta.url));

const real = (p) => {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
};
const SCRIPTS_DIR = real(dirname(fileURLToPath(import.meta.url)));
const entry = process.argv[1] ? real(process.argv[1]) : "";

if (entry && dirname(entry) === SCRIPTS_DIR) {
  dotenv.config({ path: BACKEND_ENV_FILE, quiet: true });
}
