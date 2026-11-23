# Zipverra Pro V3.9.19 — Release QA

- [ ] Deploy with private Vercel Blob, GitHub authentication, SESSION_SECRET and Workflow SDK enabled.
- [ ] iPhone PWA: select ZIP and Review; staging percentage appears, then `ZIP đã sẵn sàng`.
- [ ] Disconnect during Review staging: show retry rather than allow a premature Push.
- [ ] Tap Confirm & Push; receive a background job receipt and move to Activity.
- [ ] Immediately lock iPhone for at least the duration of a slow GitHub push; afterward reopen, verify job status and GitHub commit SHA.
- [ ] Terminate Safari/PWA after acceptance; reopened Activity reconciles the same job.
- [ ] Retry the same start request after simulated response loss; exactly one workflow runs.
- [ ] GitHub branch HEAD change between Review and execution is rejected.
- [ ] Modified ZIP / selected SHA / path is rejected on server.
- [ ] Sensitive file requires positive consent and remains security-scanned server-side.
- [ ] Direct Push and PR flows both complete and verify.
- [ ] Try two GitHub identities; job receipts are isolated per account.
- [ ] 120-MiB and 200-MiB ZIP capacity modes; observe Vercel memory/time limits.
- [ ] Check temporary Blob expiration and scheduled cleanup.
