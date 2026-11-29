# Student 3 Recovery Verification

The automated state-changing outage and recovery scenario ran successfully on 2026-11-29 against a disposable local PostgreSQL 16 container with synthetic data. After the error-disclosure fix, the API returned a generic HTTP 500 while the database was stopped; the response did not contain Prisma or filesystem details; the API process remained alive; after restart, the failed attempt left zero matching reservation rows; retry persisted exactly one row; a repeated request with the same idempotency key returned that same row and did not add a duplicate.

The executable runner, reproduction command, environment details, limitations, and timestamped raw JSONL output are documented in [`reports/student-3/recovery.md`](../../reports/student-3/recovery.md). The latest post-fix run log is [`automated-recovery-1795956281061-14320.jsonl`](../../reports/student-3/recovery-evidence/automated-recovery-1795956281061-14320.jsonl). Earlier runs remain historical evidence; the first version's response included internal Prisma/path details, which the post-fix run verifies are no longer returned.

The earlier outage, reconnection, and backup/restore evidence remains historical and is described separately in the same report. It is not presented as a substitute for the new create-failure/retry sequence.
