# Aeglo remaining implementation plan

Scope update: UI is English-only by user request. Translation, locale switching, i18n dependencies and localized-label tests are excluded. Browser-locale date formatting remains a display preference, not UI translation.

Goal: finish the locally actionable gaps in FEATURE_MATRIX.md without weakening the extension-only security boundaries.
Architecture: retain the existing encrypted snapshot format, background-owned sessions and typed UI transport. Extend the current import adapters and verification rather than replace the product.

- [x] Import: strictly parse bounded CSV, preserve Bitwarden login/note/card/identity data and custom fields/folders, support vendor CSV headers/types, refuse encrypted/unsupported inputs explicitly and show preview warnings without exposing secrets. Add synthetic format contracts and malformed-input tests.
- [x] Data integrity: test failed writes/transactions, rewrap failures, corrupt envelopes, restore merge/replace, import conflicts, reopen/persistence and near-limit backups. Fix failures at the storage/session boundaries.
- [x] Browser integrity: test username-only/Shadow DOM, hidden/ambiguous/iframe refusal, navigation changes, no-submit, stale session, revoke/ignore permissions and memory-only capture. Fix any reproduced flaw before adding compatibility claims.
- [x] Product flows: add browser tests covering all editors, bulk/folders/tags, password change, independent vault selection/move/delete, imports/exports and every restore mode. Test persistent defaults and keyboard/dialog behavior.
- [x] Release verification: add repeatable browser/OS CI configuration, local large-vault benchmark, current browser results, accessibility evidence and bundle/ZIP validation. Preserve unsupported platform labels until actually tested.
- [x] Update feature matrix, specification, README and final report to reflect the new English-only scope and actual evidence. No commit/push/publish. Owner-only license/publisher decisions and independent external security review remain external release gates.

Verification: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm build`, `pnpm check:bundle`, Playwright E2E, dependency audit and ZIP inspection. Each group is checked before updating its status.

Local implementation and automated verification completed on 2026-12-03. Browser permission revocation through native consent UI, real vendor exports, real-site coverage, other OS/browser runs, full accessibility review and independent security review remain explicit release gates, not completed checks. CI is prepared for manual execution and was not uploaded or triggered.
