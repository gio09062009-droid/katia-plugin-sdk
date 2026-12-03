# Katia Plugin SDK

TypeScript contract declarations for plugin authors and host integrations.

## Manifest v1

The SDK exposes compile-time declarations for:

- `PluginManifestV1` and `PluginActionV1`.
- Permission identifier types.
- Signed package byte input.
- Host action invocation payloads.
- Disabled installation grant records.

The normative contract is maintained in [Katia Plugin Manifest v1](https://github.com/gio09062009-droid/katia-plugin-docs/blob/main/specs/plugin-manifest-v1.md) and its [JSON Schema](https://github.com/gio09062009-droid/katia-plugin-docs/blob/main/specs/plugin-manifest-v1.schema.json).

## Important security notes

- TypeScript types are not runtime validation.
- Verify Ed25519 signatures over the exact manifest bytes before parsing.
- Validate the manifest and package digest using the canonical schema and semantic rules.
- A requested permission is not a granted permission.
- Action permissions must be a subset of manifest permissions and must match the trusted action catalog.
- Keep installations disabled until explicit consent and activation checks pass.
- The Runtime uses host-owned action handlers; plugin packages must not execute arbitrary code in the host process.

This repository currently provides types only. It does not yet include a publisher, signing-key manager, network client, installer, or runtime execution API.
