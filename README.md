# Katia Plugin SDK

SDK foundation for authors of Katia plugins.

## Manifest v1

The SDK exposes `validatePluginManifest(manifest)` from `src/manifest-validator.js`. It validates the proposed canonical schema v1 shape, including plugin identity, SemVer, SHA-256 digest, permission names, optional action declarations, and bounded display metadata.

The manifest contract is documented in [katia-plugin-docs](https://github.com/gio09062009-droid/katia-plugin-docs/blob/main/specs/plugin-manifest-v1.md). The schema and Runtime alignment are still proposals under review. Until the related PRs are accepted and the repositories are integrated, do not assume every deployed component implements this contract.

## Example

```js
import { validatePluginManifest } from "./src/manifest-validator.js";

const result = validatePluginManifest(manifest);
if (!result.valid) {
  console.error(result.errors);
}
```

## Security boundaries

- Validation is not signature verification.
- Validation is not package digest verification.
- Requested permissions are not grants or user consent.
- This SDK does not install, activate, or execute plugin code.
- A signed manifest must be verified over its exact bytes before parsing.
- The Runtime must re-check approval, installation state, and permissions at every action invocation.

Use the Runtime's trusted installation and authorization flow; do not build a separate execution path around the SDK validator.
