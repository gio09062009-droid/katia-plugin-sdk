import test from "node:test";
import assert from "node:assert/strict";
import { validatePluginManifest } from "../src/manifest.js";

const validManifest = () => ({
  apiVersion: "katia.plugin/v1",
  id: "example.plugin",
  version: "1.0.0",
  name: "Example Plugin",
  description: "A plugin used by automated tests.",
  permissions: ["profile.read", "chat.reply"],
  actions: [{
    id: "profile.lookup",
    name: "Look up profile",
    description: "Reads an approved profile field.",
    requiredPermissions: ["profile.read"]
  }]
});

test("accepts a valid v1 manifest", () => {
  assert.deepEqual(validatePluginManifest(validManifest()), { valid: true, errors: [] });
});

test("rejects null, arrays, and primitive inputs", () => {
  for (const value of [null, [], "manifest", 42]) {
    assert.equal(validatePluginManifest(value).valid, false);
  }
});

test("rejects unsupported API versions and malformed identifiers", () => {
  const manifest = validManifest();
  manifest.apiVersion = "katia.plugin/v9";
  manifest.id = "../unsafe";
  const result = validatePluginManifest(manifest);
  assert.ok(result.errors.includes("unsupported_api_version"));
  assert.ok(result.errors.includes("invalid_plugin_id"));
});

test("rejects malformed and duplicate permissions", () => {
  const manifest = validManifest();
  manifest.permissions = ["profile.read", "profile.read", " Bad Permission "];
  assert.ok(validatePluginManifest(manifest).errors.includes("invalid_plugin_permissions"));
});

test("rejects actions requesting undeclared permissions", () => {
  const manifest = validManifest();
  manifest.actions[0].requiredPermissions = ["storage.write"];
  assert.ok(validatePluginManifest(manifest).errors.includes("action_permission_not_declared"));
});

test("rejects duplicate action IDs and unknown fields", () => {
  const manifest = validManifest();
  manifest.actions.push({ ...manifest.actions[0] });
  manifest.extra = "unexpected";
  const result = validatePluginManifest(manifest);
  assert.ok(result.errors.includes("duplicate_action_id"));
  assert.ok(result.errors.includes("manifest_contains_unknown_fields"));
});

test("rejects empty or oversized action collections", () => {
  const empty = validManifest();
  empty.actions = [];
  assert.ok(validatePluginManifest(empty).errors.includes("invalid_plugin_actions"));

  const oversized = validManifest();
  oversized.actions = Array.from({ length: 51 }, (_, index) => ({
    id: `action-${index}`,
    name: "Action",
    description: "Test action.",
    requiredPermissions: []
  }));
  assert.ok(validatePluginManifest(oversized).errors.includes("invalid_plugin_actions"));
});

test("rejects invalid semantic versions", () => {
  const manifest = validManifest();
  manifest.version = "latest";
  assert.ok(validatePluginManifest(manifest).errors.includes("invalid_plugin_version"));
});
