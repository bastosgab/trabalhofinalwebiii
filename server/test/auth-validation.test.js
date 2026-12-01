import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeEmail,
  validateLogin,
  validateRegistration
} from "../auth-validation.js";

test("normalizes e-mail before database lookup", () => {
  assert.equal(normalizeEmail("  Ana@Example.COM "), "ana@example.com");
  assert.equal(normalizeEmail(null), "");
});

test("accepts valid registration details", () => {
  assert.equal(
    validateRegistration({
      name: "Ana Silva",
      email: "ana@example.com",
      password: "senha-com-8"
    }),
    null
  );
});

test("rejects malformed or oversized registration details", () => {
  assert.match(
    validateRegistration({ name: "A", email: "ana", password: "short" }),
    /nome/
  );
  assert.match(
    validateRegistration({
      name: "Ana Silva",
      email: "ana@example.com",
      password: "é".repeat(37)
    }),
    /72 bytes/
  );
});

test("validates login credentials without requiring a registration password length", () => {
  assert.equal(validateLogin({ email: "ana@example.com", password: "x" }), null);
  assert.match(validateLogin({ email: "ana", password: "x" }), /e-mail/);
  assert.match(
    validateLogin({ email: "ana@example.com", password: "x".repeat(73) }),
    /senha/
  );
});
