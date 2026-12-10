// A campaign audience the API will accept. "Groups" and "Selected people" need at least one
// choice; until then there is nothing to count, so the editor doesn't ask the API (which
// would — correctly — reject the incomplete audience with 400).
export function audienceIncomplete(audience) {
  const mode = audience?.mode || "all";
  if (mode === "tags" && !(audience.tags || []).length) return "Choose at least one group.";
  if (mode === "selected" && !(audience.recipientIds || []).length) return "Choose at least one recipient.";
  return null;
}
