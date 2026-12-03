import test from "node:test";
import assert from "node:assert/strict";
import { validatePluginManifest } from "../src/manifest-validator.js";

const validManifest = () => ({
  schema: 1,
  pluginId: "com.example.katia.weather",
  version: "1.0.0",
  packageDigest: "sha256:" + "a".repeat(64),
  permissions: ["katia.weather.read"],
  actions: [{ id: "forecast.read", requiredPermissions: ["katia.weather.read"] }],
  name: "Weather",
  description: "Sample plugin"
});

test("accepts the documented manifest v1 example", () => {
  assert.deepEqual(validatePluginManifest(validManifest()), { valid: true, errors: [] });
});

test("rejects unsupported schema, unknown properties, and malformed identifiers", () => {
  const input = { ...validManifest(), schema: 2, extra: true, pluginId: "../bad" };
  const result = validatePluginManifest(input);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((entry) => entry.code === "unsupported_schema"));
  assert.ok(result.errors.some((entry) => entry.code === "unknown_field"));
  assert.ok(result.errors.some((entry) => entry.path === "pluginId"));
});

test("requires a canonical semantic version and SHA-256 digest", () => {
  for (const version of ["01.0.0", "1.0", "v1.0.0"]) {
    assert.equal(validatePluginManifest({ ...validManifest(), version }).valid, false);
  }
  for (const packageDigest of ["SHA256:" + "a".repeat(64), "sha256:" + "A".repeat(64)]) {
    assert.equal(validatePluginManifest({ ...validManifest(), packageDigest }).valid, false);
  }
});

test("rejects malformed, duplicate, sparse, and excessive permissions", () => {
  const base = validManifest();
  for (const permissions of [[], ["katia.weather.read", "katia.weather.read"], ["../bad"], new Array(1), Array(33).fill("katia.weather.read")]) {
    assert.equal(validatePluginManifest({ ...base, permissions }).valid, false);
  }
});

test("requires action IDs to be unique and action permissions to be declared", () => {
  const base = validManifest();
  const duplicate = [{ id: "forecast.read", requiredPermissions: [] }, { id: "forecast.read", requiredPermissions: [] }];
  assert.equal(validatePluginManifest({ ...base, actions: duplicate }).valid, false);
  assert.equal(validatePluginManifest({ ...base, actions: [{ id: "admin", requiredPermissions: ["katia.admin"] }] }).valid, false);
});

test("allows a manifest without actions but it declares no callable actions", () => {
  const input = validManifest();
  delete input.actions;
  assert.equal(validatePluginManifest(input).valid, true);
});

test("rejects oversized action catalogs and unknown action fields", () => {
  const actions = Array.from({ length: 65 }, (_, index) => ({ id: "action" + index, requiredPermissions: [] }));
  assert.equal(validatePluginManifest({ ...validManifest(), actions }).valid, false);
  assert.equal(validatePluginManifest({ ...validManifest(), actions: [{ id: "run", requiredPermissions: [], code: "evil" }] }).valid, false);
});

test("rejects excessive metadata and malformed inputs", () => {
  assert.equal(validatePluginManifest({ ...validManifest(), name: " " }).valid, false);
  assert.equal(validatePluginManifest({ ...validManifest(), description: "x".repeat(501) }).valid, false);
  for (const input of [null, [], "manifest", 4]) {
    assert.equal(validatePluginManifest(input).valid, false);
  }
});
