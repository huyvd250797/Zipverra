# Zipverra Pro V3.9.20 — Deployment QA

- [ ] On iPhone PWA, select ZIP > Review; observe private ZIP Uploading % then Ready.
- [ ] Tap Confirm & Push before Ready; the confirmation sheet displays why it is blocked. No GitHub mutation is sent.
- [ ] Deliberately disconnect / misconfigure Private Blob; see a clear error and Thử tải ZIP; no disabled silent dead end.
- [ ] Reconnect / repair Vercel Storage and retry; Ready appears; checkbox and Push become actionable.
- [ ] Confirm and Push. Wait until the server returns the receipt and navigates to Activity.
- [ ] Lock iPhone after acceptance; reopen: same job finishes Commit + Verify, no repeated commit.
- [ ] Retry an ambiguous POST: Workflow idempotency returns the same run.
- [ ] Review a ZIP with security / project mismatch / Sync deletion warnings; all existing explicit consents remain required.
- [ ] Check Vercel env: BLOB_READ_WRITE_TOKEN, SESSION_SECRET, CRON_SECRET and Workflow deployment are configured.
- [ ] Check the PWA displays v3.9.20 in header, settings and cache after update.
