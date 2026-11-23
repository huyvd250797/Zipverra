# Zipverra Pro V3.9.19 — Immediate Server Background Push

## Changes

- **Prepare ZIP during Review**: automatically upload the source ZIP to private Vercel Blob as part of Review. Show only a compact staging progress indicator, readiness confirmation and retry action.
- **Confirm & Push**: send the selected manifest, signed ZIP ticket and branch HEAD to `/api/github/background-push/start`. A returned, account-bound job receipt confirms that Vercel has accepted a durable workflow.
- **Fully server-owned after acceptance**: Vercel Workflow reads and validates the staged ZIP, checks the reviewed GitHub HEAD and file SHA data, uploads selected Git blobs, creates the commit and verifies the result; optionally creates and verifies a Pull Request. None of these steps require the browser to remain open.
- **Recovery and safety**: authenticated job status can resume on reopening the app. Idempotent job starts prevent duplicate launches after a lost response. Existing path controls, source scanning, sensitive-file consent, branch checks and commit verification remain enforced. Private staged ZIPs expire automatically after one day; the cleanup cron also handles orphaned uploads.
- **UI**: shorter background-status text. No prompt to keep the phone awake for Git upload / commit / verify after acceptance.

## Required deployment configuration

- Deploy with Vercel and a **private Vercel Blob store** (`BLOB_READ_WRITE_TOKEN`).
- Configure existing GitHub OAuth/session setup and `SESSION_SECRET` (at least 32 characters).
- Configure Workflow SDK on Vercel; keep the existing GitHub app permissions.
- Configure `CRON_SECRET` for authenticated daily temporary-blob cleanup. Private Blob upload TTL is also set to one day.

## Important iPhone / iOS boundary

**The initial ZIP upload during Review still needs an active browser/network connection until the UI shows `ZIP đã sẵn sàng`.** iOS PWAs cannot guarantee ongoing file transfers once Safari is suspended or the phone is locked. **After** `Xác nhận & Push` succeeds and the server returns the durable job receipt, the user may lock the screen or close the PWA: Git blob upload, commit, verification and optional PR work run on Vercel independently.

## Verification

- Automated Node test suite, including new signed staging tickets, account isolation, request integrity, tampered Review rejection and server-only Git uploads.
- Full Next.js production build and live Vercel + GitHub end-to-end run are **not verified in this environment**. Validate on the deployed environment before relying on unattended production pushes.
