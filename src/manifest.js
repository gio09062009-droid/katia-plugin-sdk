const isRecord = (value) => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;
  if (Object.getOwnPropertySymbols(value).length > 0) return false;

  const descriptors = Object.getOwnPropertyDescriptors(value);
  return Object.values(descriptors).every((descriptor) =>
    Object.prototype.hasOwnProperty.call(descriptor, "value")
  );
};

const isSafeArray = (value, maximum) => {
  if (!Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Array.prototype ||
      value.length > maximum ||
      Object.getOwnPropertySymbols(value).length > 0) {
    return false;
  }

  const keys = Object.keys(value);
  if (keys.length !== value.length) return false;

  const descriptors = Object.getOwnPropertyDescriptors(value);
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = descriptors[index];
    if (!descriptor ||
        !Object.prototype.hasOwnProperty.call(descriptor, "value")) {
      return false;
    }
  }
  return true;
};

const isText = (value, maxLength) =>
  typeof value === "string" &&
  value.length > 0 &&
  value.trim() === value &&
  value.length <= maxLength;

const isIdentifier = (value) =>
  isText(value, 128) &&
  /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(value);

const isPermission = (value) =>
  isText(value, 128) &&
  /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/.test(value);

const hasUniqueItems = (items) => new Set(items).size === items.length;
const isStringList = (value, predicate, maximum = 100) =>
  isSafeArray(value, maximum) &&
  value.every(predicate) &&
  hasUniqueItems(value);

const hasOnlyKeys = (value, allowed) =>
  Object.keys(value).every((key) => allowed.includes(key));

const validate = (manifest) => {
  const errors = [];

  if (!isRecord(manifest)) {
    return { valid: false, errors: ["manifest_must_be_plain_object"] };
  }

  if (!hasOnlyKeys(manifest, [
    "apiVersion", "id", "version", "name", "description", "permissions", "actions"
  ])) {
    errors.push("manifest_contains_unknown_fields");
  }

  if (manifest.apiVersion !== "katia.plugin/v1") {
    errors.push("unsupported_api_version");
  }
  if (!isIdentifier(manifest.id)) {
    errors.push("invalid_plugin_id");
  }
  if (!isText(manifest.version, 64) ||
      !/^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[0-9A-Za-z.-]+)?$/.test(manifest.version)) {
    errors.push("invalid_plugin_version");
  }
  if (!isText(manifest.name, 100)) {
    errors.push("invalid_plugin_name");
  }
  if (!isText(manifest.description, 500)) {
    errors.push("invalid_plugin_description");
  }

  const permissionsValid = isStringList(manifest.permissions, isPermission);
  if (!permissionsValid) {
    errors.push("invalid_plugin_permissions");
  }

  if (!isSafeArray(manifest.actions, 50) || manifest.actions.length === 0) {
    errors.push("invalid_plugin_actions");
  } else {
    const actionIds = [];

    for (const action of manifest.actions) {
      if (!isRecord(action)) {
        errors.push("action_must_be_plain_object");
        continue;
      }

      if (!hasOnlyKeys(action, ["id", "name", "description", "requiredPermissions"])) {
        errors.push("action_contains_unknown_fields");
      }

      if (!isIdentifier(action.id)) {
        errors.push("invalid_action_id");
      } else {
        actionIds.push(action.id);
      }

      if (!isText(action.name, 100)) {
        errors.push("invalid_action_name");
      }
      if (!isText(action.description, 500)) {
        errors.push("invalid_action_description");
      }

      if (!isStringList(action.requiredPermissions, isPermission)) {
        errors.push("invalid_action_permissions");
      } else if (permissionsValid &&
          action.requiredPermissions.some(
            (permission) => !manifest.permissions.includes(permission)
          )) {
        errors.push("action_permission_not_declared");
      }
    }

    if (!hasUniqueItems(actionIds)) {
      errors.push("duplicate_action_id");
    }
  }

  return { valid: errors.length === 0, errors: [...new Set(errors)] };
};

/**
 * Validate the public metadata contract for a Katia plugin.
 *
 * This function is pure. It does not authenticate publishers, verify package
 * hashes or signatures, grant permissions, load files, or execute plugin code.
 * It accepts only plain JSON-like objects and rejects accessors and sparse arrays.
 */
export function validatePluginManifest(manifest) {
  try {
    return validate(manifest);
  } catch {
    // Malformed proxies or exotic objects must fail closed, never escape validation.
    return { valid: false, errors: ["manifest_structure_invalid"] };
  }
}
