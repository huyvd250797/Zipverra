# V3.10.0 — Modern UI/UX & Brand Identity

Baseline: V3.9.19 — Vercel Blob OIDC Compatibility Fix (not the previous rolled-back V3.9.19 background redesign).

## Changes
- Dark Navy / Electric Blue design system with accessible light theme; green for success, cyan for actions/modified files, amber for warnings, red for errors/deletions.
- New vector logo based on approved Z + Git Branch + Code + ZIP concept. Includes light/dark SVG, simplified favicon, 192/512 PNG, Apple 180 PNG and maskable 512 icon. Applied to header, desktop rail, splash and PWA metadata.
- Empty workspace, repo/branch selection, ZIP selection, compact analysis summary, detailed review, risk/confirmation dialogs, Activity, History and Settings share the updated brand. Existing functions are retained; design is adapted to existing components, not a pixel-exact reproduction of mockups.
- After successful ZIP analysis, Review automatically opens as a mobile bottom sheet or desktop large modal. Closing it leaves the reviewed ZIP, selections and filters intact in the current session. `Xem kết quả` reopens the same data. Changing ZIP, repo, branch or analysis-affecting options invalidates the previous result; check the updated result before push.
- Existing risk gates remain mandatory, including sync deletion approval, project-identity warning acknowledgement, sensitive content consent and target confirmation. Identity warnings are heuristic, not proof of source ownership. Users can return to choose another repository or ZIP.
- Activity keeps actual operation stages and differentiates server-owned jobs from pending verification. GitHub success only after verification; it does not guarantee a separate Vercel deployment.

## Deployment
No new database migration, dependencies, API changes or environment variables. Keep existing Private Vercel Blob OIDC configuration, or legacy token configuration where applicable. `@vercel/blob` remains 2.9.0. Push all files into the existing project; install dependencies and run `npm test` then `npm run build`. Deploy Preview first. Refresh PWA and check v3.10.0; iOS home-screen icon may require reinstalling the shortcut.

## Background behavior
Unchanged from V3.9.18/19: keep the app open during foreground Git blob upload and until server acknowledges the durable job. Only then can the device be locked; Commit/Verify/PR continue server-side. Do not repeat an unresolved write. Verify via Activity.

## Validation
546/546 Node tests passed (540 existing regression checks, including updated obsolete layout assertions; 6 added checks). Static HTML/CSS fixture checked in headless Chromium at 320x568, 390x844 and 1440x900 for modal bounds, visible footer, page width, reopen and checkbox state. This is a fixture, not a deployed React app or real GitHub integration test. Production build blocked by npm DNS error EAI_AGAIN. Live GitHub/Blob, iOS Safari and end-to-end interaction remain to be verified before production rollout.
