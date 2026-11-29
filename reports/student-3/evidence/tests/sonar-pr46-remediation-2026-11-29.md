# SonarCloud PR #46 remediation notes

The failed analysis on commit `b8fb3f3e1c7246706bf547b918c41ef2a69220dd` reported new-code coverage of 4.3% (required 80%) and new-code security rating C (required A). The public SonarCloud issue API identified:

- `jssecurity:S8707` at `scripts/security-audit-gate.cjs:11`: path traversal from caller-supplied CLI paths.
- `javascript:S2187` at `scripts/security-audit-gate.test.cjs`: the test file was not recognized as a test and was reported for containing no tests.

Remediation:

- Removed all audit/report/lock/exception paths from CLI arguments. The gate reads fixed workspace paths only; this prevents caller-controlled path traversal.
- Renamed the gate tests to `scripts/security-audit-gate.test.js` so Sonar recognizes the test file.
- Added c8 instrumentation for the actual gate suite and included its generated LCOV report in the existing Sonar analysis. No threshold was changed and the gate source was not excluded.
- Current measured gate coverage: 90/94 lines (95.7%), 60/67 branches (89.6%).

The next hosted Sonar analysis is required to confirm the new-code coverage and security rating. Its results are not pre-claimed here.
