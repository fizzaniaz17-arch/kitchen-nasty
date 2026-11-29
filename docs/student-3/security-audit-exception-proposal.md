# Temporary CI exception proposed for owner review: Metro `image-size` advisories

**Status: implemented as a temporary CI exception and proposed for repository-owner review in PR #46. No approval is claimed or recorded.** The gate only permits the exact advisory/package/version/dependency-path combination below, and fails if the exception is expired or no longer matches the audit and lockfile.

The machine-readable rule is [`scripts/security-audit-exception.json`](../../scripts/security-audit-exception.json). Its tests are [`scripts/security-audit-gate.test.js`](../../scripts/security-audit-gate.test.js); the gate also checks its expiry against the current UTC date and validates that raw severity totals match the complete audit vulnerability map. Test evidence: `../../reports/student-3/evidence/tests/security-audit-gate-exception-2026-11-29.txt`.

## Narrow scope proposed for review

| Field | Proposal |
|---|---|
| Package and resolved version | `image-size@1.2.1` |
| Dependency path | `packages/mobile` → Expo SDK 52 / React Native 0.76.7 → `@react-native/community-cli-plugin@0.76.7` → `metro@0.81.5` → `image-size@1.2.1` |
| Advisories | [GHSA-w3rx-r6r6-pgpr / CVE-2025-71330](https://github.com/advisories/GHSA-w3rx-r6r6-pgpr) (ICNS parser loop) and [GHSA-5p2g-fcmc-qvqq / CVE-2025-71329](https://github.com/advisories/GHSA-5p2g-fcmc-qvqq) (JXL/HEIF parser loop) |
| Impact | A crafted image parsed by Metro can cause an infinite loop and stall the developer or build process. This is a development/build-time availability risk; the dependency is not in the server production dependency tree. |
| Proposed exception | Suppress only these two advisory IDs for this exact dependency path and resolved version. Never suppress all high findings or all findings for `image-size`. |
| Compensating controls | Keep the fail-closed high/critical gate for all other findings; review provenance of new mobile image assets; avoid processing untrusted image files in developer/build workflows; retain CI job timeouts and monitor Metro/image-size releases. |
| Review condition | Review by 2026-12-29, and earlier if a fixed Metro release compatible with the Expo SDK is available. Remove the exception after the lockfile no longer contains an affected version or the affected path is removed. |

## Fix compatibility investigation

The current lockfile resolves `image-size@1.2.1` through Metro 0.81.5. Metro calls it as a function (`const getImageSize = require('image-size')`). The currently published image-size 2.x CommonJS entry exports an object with a named `imageSize` function, so overriding Metro's `^1.0.2` dependency to 2.x would break this call without a code change. Metro 0.82.5 still depends on `image-size`; Metro 0.83.8 replaces it with vendored parsers, according to the upstream [Metro release notes](https://github.com/facebook/metro/releases). The project's Expo 52 / React Native 0.76 toolchain resolves Metro 0.81.5; upgrading the coupled Metro family outside that SDK's expected range is not treated as a safe patch without a full Expo/RN compatibility migration and mobile-build validation.

The npm audit metadata reports an available semantic-version fix, but that metadata alone does not establish compatibility with Metro's CommonJS call. No forced override or Metro upgrade has been applied. Current raw audit output is `../../reports/student-3/security/npm-audit-enforcement-2026-11-29.json`; the dependency chain can be reproduced with `npm explain image-size`.

The local Expo compatibility check also reports pre-existing SDK/package drift, including React Native 0.76.7 where this Expo installation expects 0.76.9, plus Expo Router, navigation, and native-module version mismatches. Its output is `../../reports/student-3/evidence/tests/expo-install-compatibility-check-2026-11-29.txt`. This reinforces that changing the Metro family in this security-only task should wait for an explicit mobile compatibility migration and build validation.

This exact temporary exception is implemented at the user's direction and is marked for repository-owner review. No approval is represented as having occurred. The normal protected-branch review and merge requirements still apply; do not bypass them. If review declines the exception, remove it and keep the Security Audit check blocking until a compatible fix is available.
