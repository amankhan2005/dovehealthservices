// Imported first by tests that exercise file uploads: switches the working
// directory to a throw-away folder so the website's upload code (which writes
// to "uploads/..." relative to the cwd) never touches the repository's files.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const TEMP_CWD = fs.mkdtempSync(path.join(os.tmpdir(), "dove-site-test-"));
fs.mkdirSync(path.join(TEMP_CWD, "uploads", "hero"), { recursive: true });
fs.mkdirSync(path.join(TEMP_CWD, "uploads", "settings"), { recursive: true });
process.chdir(TEMP_CWD);
