# Student 3 Recovery Verification

The automated state-changing outage and recovery scenario ran successfully on 2026-11-29 against a disposable local PostgreSQL 16 container with synthetic data. The API returned HTTP 500 while the database was stopped; the API process remained alive; after restart, the failed attempt left zero matching reservation rows; retry persisted exactly one row; a repeated request with the same idempotency key returned that same row and did not add a duplicate.

The executable runner, reproduction command, environment details, limitations, and timestamped raw JSONL output are documented in [`reports/student-3/recovery.md`](../../reports/student-3/recovery.md). The run log is [`automated-recovery-1795945722035-19432.jsonl`](../../reports/student-3/recovery-evidence/automated-recovery-1795945722035-19432.jsonl).

The earlier outage, reconnection, and backup/restore evidence remains historical and is described separately in the same report. It is not presented as a substitute for the new create-failure/retry sequence.
