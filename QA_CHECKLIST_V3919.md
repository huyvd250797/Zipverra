# QA V3.9.19

- [x] Unit/regression tests: 540/540.
- [x] Source import resolution test; version package/UI/PWA synchronized.
- [x] OIDC-only, legacy-only, both, empty/incomplete configuration.
- [x] Path/size/expiry-bound put delegation and mock client transport selection.
- [ ] npm install + production build: blocked by npm registry DNS in local QA.
- [ ] Vercel Preview OIDC-only connection; ZIP containing 3 MB+ entry; confirm private upload, secure finalize, temp cleanup, commit and Verify.
- [ ] Repeat with legacy token in isolated deployment; no credentials exposed to client.
- [ ] Verify >20 MiB rejection, small-file direct path, review consent, HEAD conflict, interrupted upload retry and background job recovery in live environment.
- [ ] Production promotion only after preview passes.
