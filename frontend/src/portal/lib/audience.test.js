import { test } from "node:test";
import assert from "node:assert/strict";
import { audienceIncomplete } from "./audience.js";

test("incomplete audiences are detected before asking the API", () => {
  assert.equal(audienceIncomplete({ mode: "all", tags: [], recipientIds: [] }), null);
  assert.equal(audienceIncomplete(undefined), null);
  assert.equal(audienceIncomplete({ mode: "tags", tags: [] }), "Choose at least one group.");
  assert.equal(audienceIncomplete({ mode: "tags", tags: ["Clinical"] }), null);
  assert.equal(audienceIncomplete({ mode: "selected", recipientIds: [] }), "Choose at least one recipient.");
  assert.equal(audienceIncomplete({ mode: "selected", recipientIds: ["0123456789abcdef01234567"] }), null);
});
