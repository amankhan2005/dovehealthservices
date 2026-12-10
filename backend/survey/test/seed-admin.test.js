// survey:seed-admin — creates the first Super Admin once, never overwrites, never echoes secrets.
import { startTestServer } from "./helpers.js";
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { AdminUser, AuditLog } from "../models/index.js";
import { seedSuperAdmin, SeedError, DEFAULT_ADMIN } from "../scripts/seed-admin.js";
import { describeMongoTarget } from "../scripts/admin-cli.js";

let t;
const PASSWORD = "Seed-temporary-pass-2026";

before(async () => {
  t = await startTestServer();
});
after(async () => t?.close());

describe("survey:seed-admin", () => {
  test("defaults to the requested account", () => {
    assert.deepEqual(DEFAULT_ADMIN, { email: "admin@dovehealthcare.com", name: "Dove Health Admin" });
  });

  test("creates a verified super_admin that must change its password, with the password hashed", async () => {
    const result = await seedSuperAdmin({ ...DEFAULT_ADMIN, password: PASSWORD });
    assert.deepEqual(result, { email: "admin@dovehealthcare.com", name: "Dove Health Admin", role: "super_admin", active: true, mustChangePassword: true });
    assert.ok(!JSON.stringify(result).includes(PASSWORD), "no password in the result");
    const stored = await AdminUser.findOne({ email: "admin@dovehealthcare.com" }).select("+passwordHash").lean();
    assert.notEqual(stored.passwordHash, PASSWORD);
    assert.ok(await bcrypt.compare(PASSWORD, stored.passwordHash));
    assert.ok(stored.passwordHash.startsWith("$2"), "bcrypt hash");
    assert.ok(await AuditLog.exists({ action: "user.created_by_cli", "details.via": "seed-admin" }));
  });

  test("the seeded admin can sign in and is sent to change the password first", async () => {
    const s = await t.signIn("admin@dovehealthcare.com", PASSWORD);
    assert.equal(s.status, 200);
    assert.equal(s.data.user.mustChangePassword, true);
    const blocked = await t.api("GET", "/api/survey/admin/overview", { token: s });
    assert.equal(blocked.data.code, "PASSWORD_CHANGE_REQUIRED");
  });

  test("never overwrites an existing account (any letter case), and changes nothing", async () => {
    const before = await AdminUser.findOne({ email: "admin@dovehealthcare.com" }).select("+passwordHash").lean();
    await assert.rejects(seedSuperAdmin({ email: "Admin@DoveHealthcare.com", name: "Someone Else", password: "Another-password-2027" }), (e) => e instanceof SeedError && /already exists/.test(e.message));
    const afterDoc = await AdminUser.findOne({ email: "admin@dovehealthcare.com" }).select("+passwordHash").lean();
    assert.equal(afterDoc.passwordHash, before.passwordHash);
    assert.equal(afterDoc.name, "Dove Health Admin");
    assert.equal(await AdminUser.countDocuments({ email: "admin@dovehealthcare.com" }), 1);
  });

  test("two seeds at the same moment create only one account", async () => {
    const results = await Promise.allSettled([1, 2, 3].map(() => seedSuperAdmin({ email: "race@dove.test", name: "Race Admin", password: PASSWORD })));
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(await AdminUser.countDocuments({ email: "race@dove.test" }), 1);
  });

  test("weak passwords and bad input are refused before anything is written", async () => {
    for (const password of ["short1", "no-digits-at-all-here", "my-weak-password-2026"] /* contains the email name "weak" */) {
      await assert.rejects(seedSuperAdmin({ email: "weak@dove.test", name: "Weak Admin", password }), SeedError);
    }
    await assert.rejects(seedSuperAdmin({ email: "not-an-email", name: "X Y", password: PASSWORD }), SeedError);
    assert.equal(await AdminUser.countDocuments({ email: "weak@dove.test" }), 0);
  });

  test("the target shown never includes credentials", () => {
    const t1 = describeMongoTarget("mongodb://user:p%40ss:w0rd@ac-1-shard-00-00.x.mongodb.net:27017,ac-1-shard-00-01.x.mongodb.net:27017/dove?tls=true");
    assert.equal(t1.db, "dove");
    assert.ok(!JSON.stringify(t1).includes("user") && !JSON.stringify(t1).includes("w0rd"));
    assert.equal(describeMongoTarget("mongodb+srv://u:p@cluster0.x.mongodb.net/?retryWrites=true").srv, true);
  });
});
