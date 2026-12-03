/** Shared type declarations for Katia Plugin Manifest schema v1.
 * These types are compile-time guidance only; validate untrusted bytes at runtime.
 */

declare const pluginPermissionBrand: unique symbol;
export type PluginPermissionV1 = string & {
  readonly [pluginPermissionBrand]?: true;
};

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | readonly JsonValue[] | { readonly [key: string]: JsonValue };

export interface PluginActionV1 {
  readonly id: string;
  readonly requiredPermissions: readonly PluginPermissionV1[];
}

export interface PluginManifestV1 {
  readonly schema: 1;
  readonly pluginId: string;
  readonly version: string;
  readonly packageDigest: `sha256:${string}`;
  readonly permissions: readonly PluginPermissionV1[];
  readonly actions?: readonly PluginActionV1[];
  readonly name?: string;
  readonly description?: string;
}

/** Exact bytes are signed; do not parse and reserialize before signature verification. */
export interface SignedPluginPackageV1 {
  readonly manifestBytes: Uint8Array;
  readonly signatureBase64: string;
  readonly keyId: string;
  readonly packageBytes: Uint8Array;
}

export interface PluginActionInvocationV1 {
  readonly pluginId: string;
  readonly actionId: string;
  readonly input: JsonValue;
}

export interface PluginInstallGrantV1 {
  readonly pluginId: string;
  readonly version: string;
  readonly packageDigest: `sha256:${string}`;
  readonly grantedPermissions: readonly PluginPermissionV1[];
  readonly enabled: false;
}
