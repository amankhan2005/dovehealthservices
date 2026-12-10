// Escaping for values that visitors type into public forms and that end up inside the
// HTML of notification emails. Everything a visitor sends is text, never markup.

// Escapes the five HTML-significant characters. null/undefined become "" (not the
// string "undefined"); anything else (numbers, arrays from a crafted JSON body) is
// stringified first, so the result is always safe inside element content and in
// quoted attribute values.
export function escapeHtml(value) {
  if (value === undefined || value === null) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// For free-text fields (messages): escaped, with the visitor's line breaks kept as <br>.
export function escapeMultiline(value) {
  return escapeHtml(value).replace(/\r\n|\r|\n/g, "<br>");
}
