# Release checklist

Status: **not approved for public release**. Build artifacts are available for local review, not evidence of certification.

- [x] WXT Manifest V3 production build.
- [x] Local popup and full-page vault.
- [x] Icons at 16/32/48/128, local fonts and code.
- [x] TypeScript strict, lint and automated core/security checks (see TESTING.md for latest run).
- [x] Chromium synthetic-fixture E2E, backup download and plaintext persistence checks.
- [x] No mandatory host permissions / no default content scripts / no remote executable code checks.
- [x] Privacy, permission, cryptographic format, threat model and user documentation.
- [ ] Independent security review and review of dependency/build/update provenance.
- [x] Local React/SPA/Shadow DOM fixtures, hidden-field denial and document-ID race regression tests.
- [ ] Broad real-site compatibility and navigation-race stress testing.
- [x] Chrome stable/macOS synthetic 30-scenario browser suite.
- [ ] Edge, Brave, Windows and Linux release testing; native permission consent/revocation.
- [ ] Full screen-reader, keyboard and WCAG audit across all screens; automated checks are only partial evidence.
- [x] 10,000-record synthetic benchmark, quota/transaction failure injection, corrupt-envelope preservation and near-limit backup roundtrip.
- [ ] Low-memory/physical disk failures, browser performance and future migration recovery testing.
- [ ] Import compatibility against actual supported vendor export versions; unsupported containers remain excluded.
- [ ] Final project license, publisher identity, public privacy-policy URL and support contact chosen by owner.
- [ ] Store listing screenshots, accurate scope/limitations, permission disclosure and review of final submitted ZIP.
- [ ] Publisher authorization before uploading/publishing (no publish action is performed).

Current policy references consulted 2026-12-03: [Chrome Web Store policies](https://developer.chrome.com/docs/webstore/program-policies/policies), [minimum permissions and secure handling](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), [MV3 code requirements](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements). Recheck these at actual publication time. A local checklist does not establish policy/legal approval.

Manual-mapping build evidence: 87 core tests and 38/38 E2E scenarios on both recorded browser channels pass. This does not mark native OS-idle, native permission dialogs, other operating systems or independent security review complete.

Expansion evidence: 97 core tests, full 44/44 E2E on both Chromium and Chrome, then final Developer UI focused 5/5 on both; type/lint/format/build/bundle/ZIP pass. Before release, manually verify native Side Panel opening/closing, optional site permission dialogs and OS idle. Side Panel adds `sidePanel`; only inline.html is web-accessible to HTTPS pages.

Lifecycle evidence: 105 core tests and full 47/47 E2E on both recorded channels pass; type/lint/format/build/bundle/ZIP checks pass. Manually verify backup policies for real data, native permissions and OS idle before release. History starts with changes made by this build; logical deletion does not erase existing backup files.
