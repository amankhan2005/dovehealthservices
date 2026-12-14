// Mirrors the server's password policy (backend survey/lib/passwords.js) for instant feedback.
// The server decides; these are only hints.
export const PASSWORD_RULES = [
  { label: "At least 12 characters", test: (pw) => pw.length >= 12 },
  { label: "Three of: lowercase, uppercase, number, symbol", test: (pw) => [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(pw)).length >= 3 },
];
