# SonarCloud PR #46 remediation notes

The failed analysis on commit `b8fb3f3e1c7246706bf547b918c41ef2a69220dd` reported new-code coverage of 4.3% (required 80%) and new-code security rating C (required A). A follow-up analysis on commit `2d7091b88e6be736e183e078ff90c4d7c01b5842` changed security rating to A but reported new-code coverage of 76.4% and identified a critical reliability issue. SonarCloud's issue API identified:

- `jssecurity:S8707` at `scripts/security-audit-gate.cjs:11`: path traversal from caller-supplied CLI paths.
- `javascript:S2187` at `scripts/security-audit-gate.test.cjs`: the test file was not recognized as a test and was reported for containing no tests.
- Follow-up findings: `javascript:S2871` for default alphabetical sort in the gate, `javascript:S6582` for a non-optional lockfile guard, and `javascript:S2187` because the test file was outside the configured test source tree.

Remediation:

- Removed all audit/report/lock/exception paths from CLI arguments. The gate reads fixed workspace paths only; this prevents caller-controlled path traversal.
- Added explicit locale comparators and optional chaining to resolve the follow-up reliability/code-smell findings.
- Moved tests to `tests/security-audit-gate.test.js`, under the existing test-only source tree; enforcement code remains analyzed and covered.
- Added c8 instrumentation for the actual gate suite and included its generated LCOV report in the existing Sonar analysis. No threshold was changed and the gate source was not excluded.
- Current measured gate coverage: 91/95 lines (95.8%), 62/69 branches (89.9%).

The next hosted Sonar analysis is required to confirm the new-code coverage and security rating. Its results are not pre-claimed here.
