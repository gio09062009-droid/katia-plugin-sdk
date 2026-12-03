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


test("rejects class instances and inherited manifest properties", () => {
  class Manifest {
    constructor() { Object.assign(this, validManifest()); }
  }
  assert.equal(validatePluginManifest(new Manifest()).valid, false);

  const inherited = Object.create(validManifest());
  assert.equal(validatePluginManifest(inherited).valid, false);
});

test("rejects accessor properties without invoking their getters", () => {
  const manifest = validManifest();
  let invoked = false;
  Object.defineProperty(manifest, "name", {
    enumerable: true,
    get() {
      invoked = true;
      throw new Error("getter must not run");
    }
  });

  const result = validatePluginManifest(manifest);
  assert.equal(result.valid, false);
  assert.equal(invoked, false);
});

test("rejects sparse permission and action arrays", () => {
  const permissions = validManifest();
  permissions.permissions = new Array(1);
  assert.ok(validatePluginManifest(permissions).errors.includes("invalid_plugin_permissions"));

  const actions = validManifest();
  actions.actions = new Array(1);
  assert.ok(validatePluginManifest(actions).errors.includes("invalid_plugin_actions"));
});

test("bounds permission declarations and rejects accessor array entries", () => {
  const oversized = validManifest();
  oversized.permissions = Array.from({ length: 101 }, (_, index) => `permission.${index}`);
  assert.ok(validatePluginManifest(oversized).errors.includes("invalid_plugin_permissions"));

  const accessor = validManifest();
  const list = ["profile.read"];
  Object.defineProperty(list, "0", {
    enumerable: true,
    configurable: true,
    get() { throw new Error("array getter must not run"); }
  });
  accessor.permissions = list;
  assert.ok(validatePluginManifest(accessor).errors.includes("invalid_plugin_permissions"));
});
