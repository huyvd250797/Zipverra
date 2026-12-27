# V3.10.0 — Deployment acceptance checklist

Local source validation: 546 Node tests passed; static responsive fixture `qa/modern-review-v3100.html` tested at 320x568, 390x844, 1440x900. The fixture uses mock data and makes no API requests. Remaining acceptance tests require a real Preview deployment:

- [ ] `npm install` and `npm run build` complete.
- [ ] Verify PWA version 3.10.0, favicon, splash, home-screen icon, dark/light theme.
- [ ] Mobile Safari and desktop: no repo, pick repo and branch, change repo, choose ZIP; verify no page horizontal overflow.
- [ ] Analyze ZIP with added/modified/deleted files; modal auto opens, shows correct target and counts.
- [ ] Close via X, close button and mobile gesture; reopen using `Xem kết quả`; verify selected files, search and filters remain intact, no new analysis API call.
- [ ] Change branch/repo/ZIP/options; ensure old review is invalidated and new result required.
- [ ] Test different-project warning (heuristic); changing repo/file clears stale review; no bypass of required acknowledgements.
- [ ] Validate all risk gates, sensitive consent, sync deletion approval and final confirmation. One final mutation entry only.
- [ ] Test direct Push and PR mode in a disposable repository. Confirm foreground upload, actual server job receipt, background continuation, verify outcome and avoid duplicate commits.
- [ ] Test small file and file >3 MB on Private Blob OIDC with no legacy token; verify success, cleanup and error reporting.
- [ ] Exercise network interruption, failed upload, unresolved commit/PR, Activity recovery, History and rollback.
- [ ] Confirm GitHub success is not presented as Vercel deployment success; verify repository, branch and commit on GitHub.
