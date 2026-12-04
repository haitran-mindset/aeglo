# Testing and verification — 0.2.0

Latest local run: 2026-12-03, macOS arm64, Node 24.19.0. UI is English-only by user instruction.

## Core / integration / security

79 tests passed in six Vitest files. The original 44 tests cover crypto, sessions, origin/message boundaries, generators, all 18 RFC 6238 vectors and vault operations. Additional suites cover 13 portability contracts, 11 storage-integrity cases, five document-bound fill cases, five late-response transport cases and one 10,000-record roundtrip test. Counts overlap security/integration categories and are not added twice.

Fault injection covers quota/write failure, atomic move rollback, failed rewrap, stale wrapper writes/deletion, corrupt envelope preservation, invalid imports, source timestamps, distinct card identities, failed restore replacement, near-limit backups and schema-v1 reopen. These simulate failures; they do not certify physical disk or OS recovery.

## Browser E2E

30 scenarios: seven baseline flows, eight product flows, six form fixtures, one permission boundary, one compact editor, one header/scroll scenario, two detail/menu/footer/autofill scenarios three copy/tools/meter scenarios and one Favorites/list-privacy scenario. Results and actual browser versions: [BROWSER_RESULTS.json](BROWSER_RESULTS.json).

Coverage includes all eight editors, password change/cross-view lock, mapping/import/export and malformed UTF-8, three restore modes, vault move/delete, preferences across browser restart, 201-record pagination and bulk actions, local React controlled forms, dynamic SPA, username-only/open Shadow DOM, hidden/offscreen/ambiguous refusal, cross-origin iframe refusal, ignored-site capture denial, backup download, worker restart, OTP/QR and explicit confirmation before filling sensitive types.

Run `pnpm build` before `pnpm test:e2e`. Set `AEGLO_BROWSER_CHANNEL=chrome` or `msedge` for branded browsers. Tests copy the extension into a temporary directory and own a disposable profile. Most fixtures pregrant two synthetic HTTPS origins only in that copy; permission-denial tests use the unchanged optional permission model. Production host permissions remain optional. Native permission consent/revocation dialogs are not automated.

## Build, performance and release checks

TypeScript, ESLint, project source formatting, production build, bundle assertions and ZIP inspection passed. Bundle check verifies MV3 permissions, local assets, no default content scripts, no external messaging, no eval/Function or packaged test credentials/maps. Dependency audit results are recorded in the delivery report.

`pnpm benchmark` writes PERFORMANCE_RESULTS.json: one synthetic Node run of 10,000 records, not a low-end or browser benchmark. Lists paginate at 100 rows while search/bulk operate on all results.

The manual-only GitHub workflow prepares Ubuntu/Windows/macOS checks and selectable Chromium/Chrome/Edge. It has not been run remotely. No source was uploaded or published.

## Accessibility and limits

Prior axe-core welcome/empty-vault checks found zero automatic violations, with gradient contrast marked incomplete. Current browser tests verify keyboard search/dialog dismissal, semantic labels and responsive navigation. Full screen-reader/WCAG review, native permission prompts, context-menu/shortcut activation, real-site/vendor exports, low-memory/physical disk failures and other OS/browser combinations remain release gates. No historical database schema exists to test an upgrade migration.

## Compact UI continuation

All native visible select controls now use the shared shadcn/Radix picker. The added 400×600 popup scenario exercises keyboard open/Escape focus return, dropdown horizontal bounds, website add/remove, favorite state, created-folder reuse, tag chips, pending tags on save and collapsed TOTP/notes retention followed by editing. Source formatting, TypeScript, lint, build/bundle checks and 79 core tests pass; full dependency audit returns zero advisories. See BROWSER_RESULTS.json for channel-specific E2E results.

## Sticky header continuation

Latest Chromium suite: 24/24 pass. The new header-scroll scenario seeds 30 synthetic records, scrolls beyond 300px in popup/dashboard, checks header y=0, scrollbar width/color in both themes, modal stacking, Search focus and Lock. Production build/bundle, TypeScript, lint and source formatting pass. This extends the earlier compact-editor evidence.

Chrome stable: dedicated header-scroll scenario passed (1/1) in popup/dashboard and both themes. Screenshots: `screenshots/header-popup-light.png`, `screenshots/header-popup-dark.png`.

## Detail, menu, footer and autofill continuation

Latest full suite: 26/26 pass on Chromium and Chrome stable, zero skipped/flaky. New tests verify row-menu Edit/Delete, masked/revealed secrets, clipboard feedback, detail scroll and footer access, cancel/confirm permanent deletion, current-website context and real login autofill without submit. A final targeted Chrome run checks the cosmetic OTP progress update. No secret is sent to the page launcher; origin/session/document-bound injection checks remain in the background. Core: 79 pass; TypeScript, lint, format, build/bundle and ZIP checks pass.

## Independent middle scrolling

Header/footer now sit outside `.workspace-content`; only that middle pane scrolls. The updated browser test checks content scroll >300px while root/window scroll remain zero, header y=0 and content bounds end before the footer in a 400×600 popup. Both themes, dashboard, Search/Switch/Lock and selector border widths are checked. Popup detail has its own scroll area; auth retains scrolling for long forms. Earlier references to sticky/root scrolling describe previous iterations.

## Footer, action menu and creation-form refinement

The product-flow scenario still saves and verifies every item category with custom values, folder and tags after restructuring custom fields. Detail-design assertions additionally check zero border on the action-menu surface, an item-count badge, navigation aria-current and no active underline. TypeScript, ESLint, formatting and production bundle checks pass. Browser channel summaries are in BROWSER_RESULTS.json.

## Copy feedback, tools and master-password guidance

Three new E2E scenarios cover all detail copy kinds, temporary Check/reset, repeated copy, clipboard failure, Generator modes/copy/regeneration/use-in-item, local Security severity counts, issue navigation and the five-segment master-password guidance. The generator uses Radix single-selection radio semantics. Earlier visible clipboard-status assertions were replaced with icon-state checks; an accessible success announcement stays visually hidden. See BROWSER_RESULTS.json for current channel totals.

## Favorites and list privacy

A dedicated browser scenario stars an item through detail, filters Favorites, verifies the count and persistence after reload, returns to All items, removes the star and checks the empty state. It also asserts usernames are absent from list text while retained in detail, and title emphasis. The old restore-flow selector now matches title rather than title plus username.

## Autofill priorities 1, 2 and 4 only

Four new browser scenarios verify exact HTTPS/site matching and exclusion of HTTP/subdomain/trash records, All items and live origin changes, enable-site registration while autosave stays off (no save candidate), pending/disabled/success/reset/error behavior on a real form without submit, and shared OTP/card-confirmation/generated-password feedback. Chromium ran the full 33-scenario suite then the added fourth case separately; Chrome full-suite results are recorded in BROWSER_RESULTS.json. Real native permission dialogs remain a manual release check; fixtures pregrant only synthetic origins. Core 79/79, type/lint/format and build/bundle checks pass.

Final verification after dismiss-on-origin-change guard: four focused priority scenarios pass on both Chromium and Chrome stable. Earlier full runs passed 33 Chromium scenarios and 34 Chrome scenarios; the fourth new case was also run separately on Chromium. No failed/skipped cases in those successful runs. See BROWSER_RESULTS.json for exact runs rather than treating all runs as one invocation.

## Current verification — manual autofill mapping

87/87 core tests across seven files pass. Full suites pass 38/38 on both Chromium and Chrome stable, with zero skipped, failed or flaky tests. Four mapping browser scenarios cover editor persistence, secret-free preview, real fill without submit, ambiguous/hidden/readonly/wrong-type/new-password/cross-form refusals, partial rules, literal selector-looking values, changed fields, origin mismatch and bounded-scan refusal.

Functional UI fixtures disable `lockOnIdle` after vault creation so the host OS idle transition cannot interrupt unrelated browser assertions. Production defaults and locking behavior are unchanged. Native OS-idle locking remains a manual release check. TypeScript, ESLint, source formatting, build/bundle and ZIP integrity checks pass. Historical counts above describe earlier iterations; BROWSER_RESULTS.json contains the current full runs.

## Current expansion verification — 2026-12-04

97/97 core tests across nine files pass. Full 44/44 E2E suites pass on Chromium and Chrome stable with zero skipped/flaky. After the final scoped Developer layout, quick-copy and add-button refinement, all five expansion scenarios pass again on each channel. TypeScript, ESLint, formatting, build/manifest/bundle checks and ZIP integrity pass.

New contracts exercise persisted ciphertext tampering, refusal to overwrite changed envelopes, bounded encrypted activity and backup retention, deletion password/throttling, Developer JSON/expiry, trusted-view versus inline-frame access, literal metadata-only inline responses, expired/foreign/locked contexts and original-document binding. Browser scenarios exercise all six Developer templates, password-gated reveal/edit/quick copy, filtered expiry labels, Integrity/Activity UI, responsive sidepanel content, keyboard login selection without submit, hidden-menu refusal and metadata clearing after lock.

Native Side Panel browser chrome/open gesture, native permission dialogs and OS-idle behavior remain manual checks. An earlier Chrome setup failure was caused by packaging rebuilding output while fixtures copied it; full rerun after packaging passed. No production fallback or test retry was added. Exact runs: BROWSER_RESULTS.json.

## Item lifecycle verification — 2026-12-04

105/105 core tests in ten files pass. Full 47/47 E2E suites pass on both Chromium and Chrome stable, zero skipped/flaky/global errors. TypeScript, ESLint, formatting, production build/manifest/bundle and ZIP integrity checks pass. New lifecycle contracts cover nonrecursive versions, ignored last-used-only/client-history updates, count/age pruning, verified restoration preserving identity/status, immutable Trash deadlines, legacy timestamp migration, encrypted template CRUD/instance preservation, collision-safe encrypted backup merge, and atomic cleanup failure. Browser scenarios exercise real timeline restore, Settings retention, template create/apply/delete, shortcut absence and 31-day expiry at next unlock. Only that fixture advances the worker clock; production timing is unchanged. Native OS-idle/permission dialogs/Side Panel chrome gates remain as previously documented.
