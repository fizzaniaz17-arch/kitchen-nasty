# Member 3 use cases and Playwright traceability

This specification covers the two Member 3 workflows. Tests marked **mocked** replace API responses in the browser and prove UI behavior and request intent only. The **database-backed** workflow uses the local seeded application, real API and PostgreSQL, and reads persisted records through authenticated API calls. No mocked test is presented as proof of persistence.

## UC-S3-01 — Customer creates a reservation

**Actor:** Authenticated customer.

**Preconditions:** The customer can sign in; at least one location is available; the selected date is in the future; the requested party size and time are eligible.

**Main success flow:** (1) Open Reservations. (2) Choose location, future date, party size, and available time. (3) Optionally add a comment. (4) Submit. (5) See confirmation and the submitted reservation in the customer's reservation list.

**Alternative flows:** A1 change party size and refresh availability; A2 change date and refresh availability; A3 change location and refresh availability; A4 choose a date/party size with no available slots and receive no-slots feedback.

**Exception flows:** E1 unauthenticated visitor cannot create a reservation and receives a sign-in path; E2 missing required booking details are rejected without a POST or record; E3 reservation service rejects the POST, the error is shown, success is absent, and no record is added.

**Expected outcomes:** Successful submission confirms the booking with its submitted values; alternatives update availability or show an empty state; exceptions explain the problem and preserve data.

**Postcondition:** Success creates exactly one customer-owned reservation with the requested values. Rejected/incomplete attempts create none. In mocked cases, only the test's intercepted request/response state is asserted; the persistent database is not changed by the mock.

## UC-S3-02 — Staff manages a reservation

**Actor:** Authenticated staff member.

**Preconditions:** Staff credentials are valid; the reservation exists and is manageable.

**Main success flow:** (1) Open reservation list. (2) Find and open a reservation. (3) Review its details. (4) Change status or table assignment. (5) See the updated state.

**Alternative flows:** A1 filter the list by status; A2 combine status and date filters. Filtering changes the displayed/requested set, not reservation records.

**Exception flows:** E1 unauthenticated visitor is sent to sign-in; E2 customer is denied staff list/update/delete decisions; E3 missing reservation is not rendered as a valid detail; E4 rejected update keeps prior status and shows an error.

**Expected outcomes:** Successful management displays the chosen update; filtering displays the matching list; denied/not-found/rejected operations do not mutate the reservation.

**Postcondition:** Successful staff update persists the requested status/table change. Filters and denied or failed updates leave the reservation data unchanged.

## Flow-to-test traceability

| Flow | Exact Playwright test | Source | Evidence type and state assertion |
|---|---|---|---|
| S3-01 main success | `customer creates a reservation and admin manages the same record` | `e2e/student-3/reservation-workflow.spec.ts` | Real local API + PostgreSQL; confirmation, customer list read-back, then staff API read-back after update; fixture deleted in `finally`. |
| S3-01 A1 party-size change / no slots | `refreshes availability when party size changes and shows no-slots feedback` | `e2e/student-3/reservation-form-flows.spec.ts` | Mocked; verifies query partySize and empty-state UI; no DB write. |
| S3-01 A2 date change | `A2 — Date change re-queries availability` | `e2e/student-3/use-case-flows.spec.ts` | Mocked; verifies date query; no DB write. |
| S3-01 A3 location change | `E3 — Location change re-queries availability and clears previous selection` | `e2e/student-3/use-case-flows.spec.ts` | Mocked; verifies changed location query; no DB write. |
| S3-01 A4 no slots | `refreshes availability when party size changes and shows no-slots feedback` | `e2e/student-3/reservation-form-flows.spec.ts` | Mocked; asserts no-slots message; no DB write. |
| S3-01 E1 unauthenticated | `E1 — Unauthenticated customer sees login prompt and cannot book` | `e2e/student-3/use-case-flows.spec.ts` | Local UI; verifies sign-in prompt and no success; persistence is not queried. |
| S3-01 E2 incomplete details | `E2 — Validation error shown when required fields are incomplete` | `e2e/student-3/use-case-flows.spec.ts` | Mocked; must verify validation and zero POSTs/no success. |
| S3-01 E3 API failure | `shows the API error instead of success when reservation submission fails` | `e2e/student-3/reservation-form-flows.spec.ts` | Mocked 503; verifies error/no success; no DB write. |
| S3-02 main success | `customer creates a reservation and admin manages the same record` | `e2e/student-3/reservation-workflow.spec.ts` | Real local API + PostgreSQL; status update read back from API. |
| S3-02 usability task | `staff confirms a pending reservation and sees the updated status` | `e2e/student-3/reservation-admin-flows.spec.ts` | Mocked staff list/update; verifies action, PATCH payload, confirmation state, and mock state. No DB write. |
| S3-02 A1/A2 filters | `staff can filter reservations by status and date` | `e2e/student-3/reservation-admin-flows.spec.ts` | Mocked; verifies query parameters; reservation data unchanged. |
| S3-02 E1 unauthenticated | `E1 — Unauthenticated access to admin redirects to login` | `e2e/student-3/use-case-flows.spec.ts` | Local UI; sign-in indicator asserted; no mutation. |
| S3-02 E2 customer denied | `3. Customer role is denied staff-only reservation list (403)` and `4. Customer role is denied admin-only reservation update and delete (403)` | `e2e/student-3/security-rbac.spec.ts` | Real API under Playwright request fixture; 403; underlying state assertions are recorded in the security evidence. |
| S3-02 E3 not found | `E3 — Non-existent reservation shows error on detail page` | `e2e/student-3/use-case-flows.spec.ts` | Mocked 404; asserts “Failed to load reservation”, back link, and no customer detail. |
| S3-02 E4 rejected update | `E4 — Invalid PATCH payload is rejected by the API` | `e2e/student-3/use-case-flows.spec.ts` | Mocked 400; asserts error page, no success detail, and unchanged fixture state (`PENDING`). No DB write. |

The final reconciliation run executed all Student 3 tests: 23 passed, 0 failed. Output is `evidence/tests/member3-final-playwright-2026-11-29.txt`. Each row identifies whether the assertion is browser-mocked or uses the local API/database; mock-only rows do not claim persistent-state verification.

## Usability tasks

| Actor and task | Exact test | Validation and completion evidence |
|---|---|---|
| Customer creates a reservation | `customer creates a reservation and admin manages the same record` in `e2e/student-3/reservation-workflow.spec.ts` | Database-backed. The server rejects a past date with HTTP 400 and a correcting message; the customer list remains unchanged. The customer corrects the date, resubmits, sees confirmation, and the API read-back contains exactly one matching persisted reservation. |
| Staff confirms a reservation | `staff confirms a pending reservation and sees the updated status` in `e2e/student-3/reservation-admin-flows.spec.ts` | Mocked browser task. Staff opens the list, confirms synthetic pending data, and sees `CONFIRMED`; captured PATCH body and mock state are asserted. No database write. |

Keyboard-only customer task: `complete reservation form using keyboard-only navigation` in `e2e/student-3/usability-keyboard.spec.ts`. The test asserts the Tab sequence through location, date, party size, an available slot, optional comment, and submit, selects with keyboard, presses Enter to submit, and checks the confirmation.

## Reproduction

From repository root: `npx playwright test --project=student-3`. The configured web servers use the local API, admin, and storefront. Database-backed tests require the repository's documented local seed credentials and database; mocked tests do not require persistent fixtures. See `playwright.config.ts` and `e2e/student-3/` for the execution boundaries.
