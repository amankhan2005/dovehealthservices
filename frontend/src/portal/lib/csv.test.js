import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCsv } from "./csv.js";

test("parses quoted fields, escaped quotes, CRLF and header aliases", () => {
  const { headers, records } = parseCsv('﻿Full Name,Email Address,Phone,Group\r\n"Fox, Dana",dana@x.org,,"Clinical;PRP"\r\n"Say ""Hi""",b@x.org,410,\r\n\r\n');
  assert.deepEqual(headers, ["name", "email", "phone", "tags"]);
  assert.equal(records.length, 2);
  assert.equal(records[0].name, "Fox, Dana");
  assert.equal(records[0].tags, "Clinical;PRP");
  assert.equal(records[1].name, 'Say "Hi"');
});
