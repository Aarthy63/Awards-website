import test from "node:test";
import assert from "node:assert/strict";
import { validateNomination } from "./businessRules.js";

const validNomination = {
  awardId: "award-id",
  nomineeName: "Aarav Sharma",
  ageGroup: "18-25",
  mobile: "+91 9876543210",
  email: "aarav@example.com",
  socialUrl: "https://example.com/aarav",
  bio: "A fictional nominee and community volunteer."
};

test("accepts a complete nomination for an adult nominee", () => {
  assert.deepEqual(validateNomination(validNomination), {});
});

test("requires guardian details for nominees aged 8 through 17", () => {
  const errors = validateNomination({ ...validNomination, ageGroup: "13-17" });
  assert.equal(errors["guardian.name"], "Guardian information is required for nominees under 18.");
  assert.equal(errors["guardian.relationship"], "Guardian information is required for nominees under 18.");
  assert.equal(errors["guardian.mobile"], "Guardian information is required for nominees under 18.");
});

test("rejects malformed email, phone, and non-http profile URLs", () => {
  const errors = validateNomination({ ...validNomination, email: "nope", mobile: "x", socialUrl: "javascript:alert(1)" });
  assert.ok(errors.email);
  assert.ok(errors.mobile);
  assert.ok(errors.socialUrl);
});
