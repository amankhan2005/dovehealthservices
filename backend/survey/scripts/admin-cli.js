// Shared helpers for the admin scripts (seed-super-admin.js, remove-old-super-admin.js,
// reset-admin-password.js, reset-admin-2fa.js).
// No side effects on import.

import readline from "node:readline";

export function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

// Reads a line without echoing it (passwords). Resolves "" when not in a terminal.
export function promptHidden(question) {
  return new Promise((resolve) => {
    if (!process.stdin.isTTY) return resolve("");
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

export function promptLine(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

// "user:pass@host1:27017,host2:27017/dbname?opts" → { hosts, db } — credentials are dropped.
export function describeMongoTarget(uri) {
  const rest = String(uri).replace(/^mongodb(\+srv)?:\/\//, "");
  const noCreds = rest.includes("@") ? rest.slice(rest.lastIndexOf("@") + 1) : rest;
  const [hostPart, pathPart = ""] = noCreds.split("/");
  return { hosts: hostPart.split("?")[0], db: pathPart.split("?")[0] || "(default: test)", srv: /^mongodb\+srv:/.test(String(uri)) };
}
