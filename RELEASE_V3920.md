# Zipverra Pro V3.9.20 — Push Review Gate Recovery

## Fixed

- Upload & Review could look ready while the private ZIP had not yet been staged on Vercel. Push readiness was blocked by a separate silent condition; the confirmation sheet did not show the root cause or recovery action.
- The staged ZIP now has a visible Ready / Uploading (%) / Failed status inside Review and, when blocked, inside the final confirmation sheet. Failed uploads show an actionable error and **Thử tải ZIP**. No new GitHub mutation occurs until a fully staged, filename/size-matching ZIP is acknowledged.
- iOS uploads are aborted after 90 seconds without progress or 10 minutes total, and a stale upload cannot mark a newer ZIP ready. A fresh retry cancels the obsolete transfer.
- Server `/api/github/background-push/start` now fails clearly when Private Blob is unconfigured or the expected staged ZIP is missing / mismatched. Error text remains visible on the confirmation sheet, instead of only in the Activity tab.
- UI and PWA cache version bumped to V3.9.20.

## Unchanged guarantees

- The user confirms selected changes and risk consents before a GitHub mutation.
- After Vercel accepts the durable Workflow and returns a signed job receipt, Git upload, Commit and Verify run on the server, independently of whether the iPhone stays unlocked.
- Initial ZIP upload during Review still needs the iPhone to remain online and active until Ready is shown. Never indicate that an unacknowledged upload is running safely in the background.
- Server-side permission / sensitive-file / HEAD checks, non-duplicating Workflow start, and GitHub commit verification remain in place.

## Deployment prerequisite

A connected Private Vercel Blob store, `BLOB_READ_WRITE_TOKEN`, stable `SESSION_SECRET`, existing GitHub App auth, Workflow SDK, `CRON_SECRET`. Configuration is required on the deployed Vercel project; source changes alone do not provision Storage.

## QA evidence

- Node test suite 543/543 passed (including six new tests for ZIP staging gating and server preflight).
- TypeScript parser syntax check: 6 critical JS/JSX files, 0 syntax errors.
- Production Next.js build and live Vercel + GitHub integration have not been executed in this sandbox because dependencies could not be installed.
