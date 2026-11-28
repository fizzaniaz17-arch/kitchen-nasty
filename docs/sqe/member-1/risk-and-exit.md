# Risk Register and Exit Criteria

Likelihood and impact use 1 (lowest) through 5 (highest). Score is `L × I`: Low 1–4, Medium 5–9, High 10–16, Critical 17–25.

| Risk | Type | L | I | Score/level | Owner | Mitigation and technique | Depth |
|---|---|---:|---:|---|---|---|---|
| R-P01 Double booking because creation does not enforce conflicts | Product | 4 | 5 | 20 Critical | Reservations owner | Transactional conflict check; MCC/concurrency integration tests | API + DB |
| R-P02 Invalid status jumps bypass lifecycle | Product | 4 | 4 | 16 High | Reservations owner | Transition map; state-transition tests | Unit + API |
| R-P03 Assigned table is too small, inactive, or from another location | Product | 4 | 5 | 20 Critical | Table owner | Validate assignment; boundary/MCC tests | Unit + integration |
| R-P04 Past reservations can be created | Product | 3 | 4 | 12 High | Reservations owner | Fixed and regression-tested in open PR #8; main remains exposed until review and merge | Unit + integration |
| R-P05 Availability contract differs from docs/client assumptions | Product | 4 | 3 | 12 High | API owner | Contract review and schema tests | API |
| R-P06 Race allows duplicate table names | Product | 3 | 3 | 9 Medium | DB owner | Composite unique constraint and concurrency test | DB integration |
| R-P07 Deleting any historically referenced table is permanently blocked | Product | 2 | 3 | 6 Medium | Product owner | Confirm retention policy; state/age partitions | API |
| R-P08 Staff list is not visibly scoped by staff location | Product | 3 | 4 | 12 High | Auth owner | Authorization requirement and IDOR tests | API/E2E |
| R-PR01 Function-level Sonar complexity for `updateReservation` (`03d977c`) | Project | 4 | 3 | 12 High | Member 1 | **Resolved in PR #43 (`46163492454`):** scanned `updateReservation.ts` onto default `master` branch (`1fe23821`), returning SonarCloud Cyclomatic Complexity `9` (Cognitive `8`), matching manual CFG `V(G)=9` (0 difference). Earlier HTTP 403/404 Free-plan non-main branch error retained as history. | Static analysis |
| R-PR02 Coverage/mutation scope exceeds remaining schedule | Project | 4 | 4 | 16 High | Member 1 | Inventory, prioritize critical rules, daily evidence runs | Unit/tooling |

## 5×5 matrix

| Impact \ Likelihood | 1 | 2 | 3 | 4 | 5 |
|---|---:|---:|---:|---:|---:|
| 5 | 5 M | 10 H | 15 H | 20 C | 25 C |
| 4 | 4 L | 8 M | 12 H | 16 H | 20 C |
| 3 | 3 L | 6 M | 9 M | 12 H | 15 H |
| 2 | 2 L | 4 L | 6 M | 8 M | 10 H |
| 1 | 1 L | 2 L | 3 L | 4 L | 5 M |

## Exit criteria

| ID | Target and reason | Evidence | Actual | Status/release effect |
|---|---|---|---|---|
| EC-01 | 100% statement and branch coverage for selected server business logic; controls R-P01/R-P03 | Vitest LCOV and latest `main` Member 1 run `46165315180` (`d2b85bb`) | **124/124 passed**; 100% statements, branches, functions, and lines (`evidence/main-d2b85bb-coverage/`); historical PR #8 `59/59` evidence preserved | Pass |
| EC-02 | Mutation score at or above justified CI threshold and at least 15 survivors classified | Stryker output (`reports/mutation/main-5084013/`) and `mutation-analysis.md` | **71.24%** (705 killed, 285 survived, 0 no-coverage, 1 timeout / 991 total); 15+ survivors classified in both historical and final builds; CM-A & CM-B killed | Pass (60% threshold) |
| EC-03 | Sonar quality gate passes; verify function-level complexity vs manual CFG | Main run `46165315180`; PR #41 overall exports; PR #43 scratch complexity run `46163492454`; manual CFG | `main` (`d2b85bb`) Quality Gate **OK** (`Passed`). Scratch analysis `1fe23821` (`03d977c`) returned **Cyclomatic Complexity = 9** (Cognitive = 8), matching manual `updateReservation` **V(G) = 9** (0 difference). | Pass |
| EC-04 | Required PR checks and repository CI pass; preserve historical blocked/fix PR evidence | GitHub runs and Ruleset `28089176` | Ruleset `28089176` enforces **9 required status checks** on `main` PRs; PR #40 & PR #43 passed all 15 checks and merged to `main` (`d2b85bb`). PR #6 (historically blocked at `1eedc87`) and PR #8 (red-to-green fix) are merged with original screenshots preserved. | Pass (Production release remains HOLD) |

## AI and viva record

AI assistance produced the initial test/configuration/documentation draft. Member 1 must verify every rule against source, rerun all commands at the reported commit, inspect survivor classifications, and explain any accepted threshold. Viva anchors: statement coverage executes statements while branch coverage proves outcomes; MCC enumerates feasible condition combinations while MC/DC demonstrates independent effect; mutation survivors may be equivalent, uncovered, or weakly asserted; `V(G)=9` comes from 26 edges and 19 nodes and 8 explicit decisions plus the formula baseline, not nine independent decisions; required checks only block merges when the repository ruleset names them. The past-date fix is verified on PR #8 but is not yet part of `main`.
