# Aeglo — Delivery Report 0.2.0

December 3, 2026. As requested, multilingual implementation is excluded from scope; the UI uses English. No i18n framework or locale switcher is added.

## Additional implementation

- Strict CSV import with size/row limits, malformed UTF-8 rejection, vendor headers, and field mapping. Bitwarden JSON accepts login/note/card/identity records, custom fields, folders/tags, and source timestamps; previews identify unsupported data. Linked fields retain reference IDs without simulating dynamic values. KDBX/1PUX remain unsupported.
- Data is preserved on quota/write/transaction/rewrap/restore failure. Revision and wrapped-key checks prevent stale sessions from overwriting data after a master-password change. Encryption format and schema remain v1.
- Autofill is bound to a browser-issued document ID after a secret-free probe, with tab/origin/session rechecks. Hidden/offscreen/ambiguous fields are refused; tests cover React, SPA, username-only flows, open Shadow DOM, and cross-origin iframes.
- Late sensitive responses after session lock are rejected. Temporary captures are cleared on permission revocation, autosave disablement, or ignored sites. Actual native permission dialogs still require manual verification.
- Fixed vault selection after deletion, asynchronous import state, and permission-revocation errors. Added accessible labels and semantic main content. Vault/security lists paginate at 100 rows; search and bulk operations still cover all matching results.
- Added UI tests for eight editors, master-password changes, multiple vaults/move/delete, import/export, three restore modes, preferences across browser restarts, and bulk operations across pages.
- Added a benchmark and manually triggered CI for Ubuntu/Windows/macOS with selectable Chromium/Chrome/Edge. Source had not been uploaded and remote workflows had not been run at this stage.

## Verification evidence

- TypeScript, ESLint, and project source formatting: passed.
- Vitest: **79/79 tests**, six files, covering crypto, RFC 6238, import, storage faults, transport, and document-bound fill.
- Actual E2E results and browser versions: [BROWSER_RESULTS.json](BROWSER_RESULTS.json). Each channel ran 30 scenarios using temporary profiles and synthetic data on macOS arm64.
- Production build, manifest/bundle checks, and ZIP inspection: passed; 23 files, 1,419,523 unpacked bytes, ZIP approximately 556 KiB. Test source/credentials are not packaged.
- Full dependency audit at the last check: **0 advisories** at all severities. This is not a provenance or malware audit.
- 10,000-item benchmark: create 251 ms, unlock 348 ms, mutation 109 ms, audit 11 ms; ciphertext 4,743,011 bytes. This is one synthetic Node/macOS arm64 run, not certification of low-end devices or browser performance. See [PERFORMANCE_RESULTS.json](PERFORMANCE_RESULTS.json).
- Additional internal code review fixed lost linked-field IDs; the final review found no new P1/P2 issues within the change scope. This does not replace independent security review.

## Artifact and installation

ZIP: `.output/aeglo-0.2.0-chrome.zip`.

SHA-256: `3250a8d3e5e3c43aa7fb7c619b46f0144bf8185667cdafcaac151fed6e6914bf`.

Open `chrome://extensions`, enable Developer mode, choose Load unpacked, and select `.output/chrome-mv3`. See README and USER_GUIDE.md for details.

## Limitations and release gates

Locally implementable/verifiable work for this iteration was completed. **Public release was not approved at this stage**: independent security review, actual Windows/Linux/Edge/Brave testing, real-site and actual vendor-export testing, native permission consent/revocation, full screen-reader/WCAG audit, low-memory/physical-disk failure checks, and owner decisions on license/publisher/privacy URL remained. Prepared CI does not establish that those platforms passed.

At this stage, Passkeys, closed Shadow DOM/cross-origin iframe filling, secret history, clipboard auto-clearing, and KDBX/1PUX containers were not advertised as supported. Unverified platform capabilities were not replaced with placeholders or security bypasses. No history schema existed for an upgrade migration.

At this stage, no commit, push, Git initialization, or publishing had been performed. Tests used no real user data. Full lists: [FEATURE_MATRIX.md](FEATURE_MATRIX.md), [TESTING.md](TESTING.md), [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).

## Form and selector update

Selects in the editor, Settings, import/restore, filters/sorting, and vault selection now use shadcn/Radix. Compact forms provide separate URL rows, Add another website, collapsible TOTP/Custom fields/Notes/Organization sections, a dedicated QR button, folder selection/creation, tag chips, and a favorite star. Populated sections open automatically when editing; collapsing them preserves data. New tests verify the 400×600 popup, keyboard/Escape focus return, dropdown bounds, and persistence on reopening.

New screenshots: [compact editor](screenshots/compact-editor.png), [dropdown](screenshots/compact-dropdown.png). New UI dependencies: radix-ui, cn, and class-variance-authority; inventory/license notices were regenerated. Chrome stable and Chromium both passed 23/23 E2E, with none skipped.

## Header and scrollbar

The header remains visible when scrolling popup/dashboard. Logo/vault-name/switch controls are more compact; Search/Open full vault/Lock buttons use theme-matched surfaces and borders. Scrollbars are thin, rounded, and themed. Fixed popup flex sizing so sticky positioning is not constrained to a 600px box. The latest Chromium suite at this stage passed 24/24, including deep scrolling in both themes and Search/Switch/Lock verification.

Chrome stable: dedicated header-scroll scenario passed (1/1) in popup/dashboard and both themes. Screenshots: `screenshots/header-popup-light.png`, `screenshots/header-popup-dark.png`.

## Detail, action menu, footer and autofill

Redesigned details include an identity card, grouped information, copy/reveal buttons, collapsible metadata, and an autofill area identifying the target website. Each item row has a shadcn Edit/Delete menu; Trash provides Delete forever and a confirmation modal. The curved footer cradles the + button from the reference; detail padding/scrolling keeps the last action accessible. Autofill has a dedicated button, website context, and a secret-free shield marker on the page.

Core 79/79; full E2E 26/26 on Chromium and Chrome stable; build/bundle, typecheck, lint, formatting, and ZIP integrity passed. Screenshots: `screenshots/item-detail-popup.png`, `screenshots/item-detail-popup-dark.png`, `screenshots/autofill-list.png`, `screenshots/autofill-detail.png`, `screenshots/item-actions.png`.

## Separate scrolling content from the header/footer

Replaced root/sticky scrolling with three independent regions: header, scrolling `.workspace-content`, and footer. The root/window does not scroll while a vault is open; only the middle pane has a muted gold themed scrollbar. Details keep their own scroll pane. Selects use shadows/focus rings without borders. Footer side arcs are lower while the center still cradles the + button. Chromium and Chrome stable both passed 26/26 E2E; typecheck, lint, formatting, build/bundle, and ZIP integrity passed.

## Footer, action menu and form refinements

Removed the footer active underline and lowered navigation, preserving aria-current and a neutral keyboard focus indicator. Item DropdownMenu borders were removed separately from Select. List counts use clearer gold badges. Item forms have consistent inputs and two-row custom-field blocks: name/type/remove above, value below, preserving labels and validation. Chromium and Chrome stable both passed 26/26 E2E; typecheck, lint, formatting, build/bundle, and ZIP integrity passed. New screenshots: `screenshots/create-card-fields.png`, `screenshots/item-actions.png`.

## Copy, Generator, Security and master-password meter

All copy actions use CopyButton: Check for approximately two seconds, then Copy again, without visible success text. Errors, timer cleanup, and stale async results on unmount/value changes are handled; screen readers retain a hidden announcement. Generator has a result card and a shadcn three-mode selector; autofill is distinct from copying. Security shows real counts by severity. The user confirmed a segmented master-password meter: five length-guidance steps, without claiming entropy.

Core 79/79 and full E2E 29/29 on both Chromium and Chrome stable, zero skipped/flaky; typecheck, lint, format, build/bundle, and ZIP integrity passed. Screenshots: `screenshots/generator-redesign.png`, `screenshots/security-redesign.png`, `screenshots/master-password-segments.png`.

## Favorites and list presentation

Popup All items/Favorites shortcuts include a starred-item count. Titles are larger/bolder; subtitles show only item types, while usernames remain in details and search. The Favorites empty state explains starring. Tests cover star/unstar, counts, filtering, reopening, and usernames staying out of list rows. Chromium and Chrome stable passed 30/30 E2E; typecheck, lint, formatting, build/bundle, and ZIP integrity passed. Screenshot: `screenshots/favorites-popup.png`.

## Autofill — priorities 1, 2 and 4 only

On HTTPS sites the popup prioritizes exact-origin active logins, with All items and an empty state; usernames stay hidden. Enable Aeglo on this site manages permissions/script registration without changing autosave. Manage autosave opens Settings. Shared FillButton handles pending/disabled, Check + Filled for approximately two seconds, reset, and specific errors. Login, OTP, confirmed card/identity, and generated-password fills provide feedback without submitting. Changing tab/origin dismisses the stale sharing dialog.

This iteration did not restore the cancelled iframe dropdown, new protocol, keyboard account selection, or launch context. Manifest/CSP, message schema, and core guards were unchanged. Core 79/79; Chromium full 33 passed, followed by an added test and final-focused 4/4; Chrome full 34/34 and final-focused 4/4 passed after the last UI guard. Typecheck/lint/format/build/bundle/ZIP integrity passed. Exact results: BROWSER_RESULTS.json. Screenshots: `screenshots/autofill-matches.png`, `screenshots/autofill-success.png`, `screenshots/autofill-error.png`.

## Advanced autofill — manual ID/name mapping

Added Advanced autofill for Login: select an HTTPS origin from Website URLs, configure Username/Password by ID or Name, or leave the counterpart Automatic. Test mapping highlights for approximately 2.5 seconds without credentials or input changes. Invalid/duplicate/hidden/readonly/wrong-type/cross-form targets or truncated scans are refused before filling. Mappings remain encrypted and survive Aeglo JSON/backup; CSV does not preserve them. No direct input picker or previously cancelled inline dropdown was added in this iteration.

Changed schema/messages/autofill/browser-fill/background, ItemEditor, new AutofillMappings, styles, and core/E2E tests. Review found no concrete P1/P2. Core 87/87; full 38/38 E2E on Chromium and Chrome stable, zero skipped/flaky. TypeScript, ESLint, formatting, build/bundle, and ZIP integrity passed. UI fixtures disable host OS-idle locking; production defaults are unchanged and native idle remains a manual gate.

Screenshot: `screenshots/advanced-autofill-mapping.png`. Package `.output/aeglo-0.2.0-chrome.zip`: 571816 bytes; unpacked 1429163 bytes. SHA-256: `695e0027f3b226f28d0779a7261dfa3fe29fdc4608d22e7003bba0089b9cd1a8`. Instructions: USER_GUIDE.md, Advanced autofill. Browser results: BROWSER_RESULTS.json.

## Settings and file selection — 2026-12-04

Settings includes a vault summary, icon/description groups, native-checkbox switches preserving semantics, and existing selects. Dashboard uses two columns, popup one, with light/dark themes. Shared FilePicker covers Import, Restore, and TOTP QR: keyboard operation, truncated filenames, format hints, reading state, and same-file retry. The native file input uses hidden so global input CSS cannot cause horizontal overflow. No core, schema, or dependency changes.

Changed ui/Settings.tsx, ui/FilePicker.tsx, ui/DataManager.tsx, ui/ItemEditor.tsx, ui/styles.css; added tests/e2e/settings-design.spec.ts. Chromium passed 16/16 relevant E2E for Settings, Import/Restore/export, QR, CRUD, and related regression. Typecheck, ESLint, formatting, build/bundle, and ZIP integrity passed. Full suite/Chrome stable were not rerun in this UI iteration. Static review found no P1/P2.

Screenshots: screenshots/settings-popup-light.png, settings-popup-dark.png, settings-dashboard-light.png, settings-dashboard-dark.png, and file-picker-import.png. New ZIP .output/aeglo-0.2.0-chrome.zip: 573811 bytes, SHA-256 fed9cd71920a7fd1a000c57387c9fce36d6000ba91f9c0a0d7fd6adfb9b86921; supersedes earlier artifacts.

## Vault expansion — 2026-12-04

Settings follows the reference: section headings, descriptive action rows, Data & Backup summary, and Back up now. Inline Autofill uses an extension iframe with up to eight accounts and Alt+ArrowDown/Up/Down/Home/End/Enter/Escape. Context binds tab/origin/document/session and expires after two minutes. Only titles/IDs reach the iframe; passwords enter guarded injection only after selection. Hidden/obscured menus, stale contexts, and locked sessions cannot fill. OTP/new-password fields retain popup workflows.

Browser Side Panel uses a private entrypoint opened from Settings. Permanent deletion checks the master password in background; Developer view/edit/quick-copy reverifies each view. Export/change retain verification. Security Activity stores up to 200 encrypted enum/timestamp entries without secrets, titles, URLs, or usernames; it is not immutable. Integrity Check authenticates stored ciphertext and the active vault schema, without repair or detection of rollback to an older valid backup.

Developer Vault includes six templates (API Key, Access Token, Database Credentials, Environment Variables, JSON Secrets, Recovery Codes), Project/Environment filters, expiry labels, direct creation, and verified copying. Switching templates preserves previous fields. No dependencies, shell execution, cloud sync, or provider management were added.

Core 97/97 in nine files; full 44/44 E2E on Chromium and Chrome stable passed. After the final scoped Developer UI refinement, five expansion scenarios passed again on both channels. Type/lint/format/build/bundle/ZIP integrity passed. Static review found no concrete P1/P2. An earlier Chrome run hit a WXT ZIP rebuild/fixture-copy race; a separate rerun after packaging passed fully without adding retries. Native Side Panel chrome/open gestures, native permissions, and OS idle remain manual gates. Developer verification is a user-verification step inside an already unlocked trusted UI, not a separate encryption boundary.

Main files: core/{schema,crypto,database,vault-service,messages,developer,inline-background,inline-controller,autofill,browser-fill}; entrypoints/{background,capture.content,inline,sidepanel}; Settings, SecurityTools, VerifyDeveloper, DeveloperFields/Filters/QuickCopy, App/ItemEditor/FilePicker, styles, config/check-bundle, and focused tests. Screenshots in docs/screenshots: data-backup-reference.png, developer-vault.png, security-integrity-activity.png, browser-sidepanel.png, inline-autofill-menu.png.

New artifact: `.output/aeglo-0.2.0-chrome.zip`, 584548 bytes; unpacked 1470407 bytes. SHA-256 `41e2707aa8bb0401878d1d498ae590aade5a4109342747a93b23ad99039ed845`. Supersedes earlier artifact checksums; no publishing/commit at this stage. Instructions: USER_GUIDE.md; evidence: BROWSER_RESULTS.json.

## Item lifecycle — 2026-12-04

Removed only the popup Developer shortcut; sidebar/category access remains. Vault Timeline keeps nonrecursive version snapshots inside encrypted items, describing change types/times without rendering old secrets in lists. Restore version verifies the master password, preserves ID/createdAt/current lifecycle, and snapshots current content before replacement. Last-used-only updates create no version. Defaults: 10 versions/90 days; Settings offers 5/10/20 and 30/90/180 days. Changes predating this feature cannot be recovered.

Custom Item Templates store encrypted field names/types, with Settings CRUD and selection when creating a Custom secret. No default secret values; applying keeps entered values, and editing/deleting definitions does not change instances automatically. Backup/move preserve versions/definitions; merge handles template ID/name collisions. JSON item export retains history/instance fields, not vault-wide definitions; CSV retains neither history nor templates. Plaintext JSON warnings include old secrets.

Trash uses a backend-owned timestamp, unchanged by favorite/edit/repeated Trash actions. Restore within 30 days or verified Delete permanently. At 30 days, cleanup runs on unlock/while unlocked through serialized alarm maintenance/writes, removing history too. Legacy Trash uses original updatedAt. Data stays encrypted; locked vaults wait for unlock. Logical deletion does not erase old backups/journals/media. Write failures do not discard prior in-memory state.

Main files: core/schema.ts, item-lifecycle.ts, vault-service.ts, messages.ts; background maintenance/actions; ItemTimeline, TemplateManager, ItemEditor, ItemDetail, Settings, App, DataManager, styles; lifecycle tests and Developer-filter access tests. No dependencies or cryptographic envelope/IndexedDB version changes. Read-only review found no concrete P1/P2.

Core 105/105 in ten files; full 47/47 E2E on Chromium and Chrome stable, zero skipped/flaky/global errors. Type/lint/format/build/bundle/ZIP integrity passed. One new test initially assumed Save from Settings opened details; it was corrected to navigate through All items, matching existing behavior. Previous native release gates remain. Screenshots in docs/screenshots: item-timeline.png, custom-item-templates.png, trash-retention.png.

Final artifact `.output/aeglo-0.2.0-chrome.zip`: 589067 bytes; SHA-256 `33f1b23cd73a754a6c5e7e77af5b121d23635cf3f3fb96a77a7e3f0609aa5a49`. Supersedes earlier checksums. No commit/publishing at this stage. Instructions: USER_GUIDE.md; exact runs: BROWSER_RESULTS.json.

## Custom tile and Item type icons

Added + Custom beside the four Vault categories, opening emptyItem(custom) with Item template. AppSelect accepts optional optionIcons; ItemEditor supplies Lucide icons for all eight types, preserving text labels/values/typeahead. Menu/selected-value icons are gold and aria-hidden; five columns fit 400px popup and 360px panel layouts. Files: ui/App.tsx, AppSelect.tsx, ItemEditor.tsx, styles.css; new tests/e2e/custom-tile.spec.ts.

Chromium passed 4/4 relevant E2E: layout bounds, icons for all eight types/selected value, keyboard focus/Home/Enter/Escape, Custom creation, compact editor, templates, and eight-category persistence. Type/lint/format/build/bundle/ZIP integrity passed. Static review found no P1/P2. Core/full suite/Chrome were not rerun in this small UI iteration. Screenshots in docs/screenshots: custom-tile-light.png, custom-tile-dark.png, item-type-icons.png. New ZIP: 589306 bytes, SHA-256 `238239f100658d810f9b1988838e3c8471ac19a663088b44b2c1b8377f755972`; supersedes the previous artifact.

## English-only release — 0.2.1

Translated the Product Specification and this report into English while preserving their requirements and historical verification records. The application already used English UI text; date/time displays now explicitly use English with the local timezone, with the existing ISO option and stored preferences preserved. User-entered content is unchanged.

Verification: 108/108 core tests; 5/5 targeted E2E on Chromium and 5/5 on Chrome, including an English UI scenario with browser locale vi-VN. The targeted runs cover timeline, Trash, Settings, and default view/category preferences; the entire E2E suite was not rerun for this release. TypeScript, ESLint, Prettier, production build, bundle checks, and ZIP integrity passed.

Artifact: `.output/aeglo-0.2.1-chrome.zip`. SHA-256: `ae2d222473fd556f04f59f5779b9916c3299292546d53ffa1fffb8ea9f1b0aa8`. Upload this package as version 0.2.1 in the Chrome Web Store dashboard. Store submission remains manual.

## Field matching and compact autofill — 0.2.2

Fixed onboarding artwork margins for the 400px popup and 320px side panel, preventing horizontal overflow. Login fields now expose Auto/Name/ID controls directly; manual rules remain scoped to exact saved HTTPS origins. Removed login fields can be added again and are skipped by both toolbar and inline autofill. Their state is stored in encrypted item snapshots and participates in version history. Existing items retain their previous behavior. Mapping preview and removal of rules for deleted website URLs remain available.

Inline account rows now use larger SVG key icons, stronger titles and a lighter focus treatment; keyboard navigation and no-submit behavior are preserved. This website item icons are also larger.

Verification: 109/109 core tests and 13/13 targeted E2E on each of Chromium and Chrome, including popup/side-panel overflow, literal mappings, per-origin rules, removing/readding fields, disabled-field toolbar/inline fills, ambiguous password inputs, and keyboard account selection. TypeScript, ESLint, Prettier, production build, bundle checks and ZIP integrity passed. The complete E2E suite was not rerun.

Artifact: `.output/aeglo-0.2.2-chrome.zip`. SHA-256: `74c4e76b413d0f33a6a05eb08e382c17a888313adba1c3541ece0df41223856c`.

## Compact field matching and custom targets — 0.2.3

Moved Auto/Name/ID selectors into the label row while keeping the value input full width. Exact identifiers occupy a separate full-width row only when needed. Replaced repeated per-field HTTPS notes with one contextual Websites hint, hidden once a valid HTTPS website is present.

Added optional exact-origin rules to custom fields on Login, Card, Identity and Custom items. Rules are validated against saved URLs, retained in encrypted snapshots/history and JSON backups, and remain optional for existing records. Login toolbar/inline fills include custom fields; Custom items use the existing confirmed-sharing flow and require a matching saved HTTPS URL. Auto resolves unique literal name/ID or recognized autocomplete targets. Explicit missing/ambiguous targets and conflicting targets fail before writes. Mapped custom PIN/password inputs are excluded from standard password inference; card month inputs remain supported. Orphaned custom rules can be removed in the editor. No dependencies or IndexedDB/cryptographic envelope version changes.

Verification: 112/112 core tests; full Chromium E2E initially 52/54 passed, with the unlock/default-view and Settings layout tests failing. Both passed on a focused 2/2 rerun without code changes. New custom-field and compact-form scenarios passed in the full run. A separate Chrome run passed 18/18 related E2E with zero skipped/flaky tests. TypeScript, ESLint, Prettier, production build, bundle checks and ZIP integrity passed. Static review found two issues (month inputs and custom password candidates), both fixed and covered by E2E.

Artifact: `.output/aeglo-0.2.3-chrome.zip`. SHA-256: `66157f6b82fa24a5494033b3471377ea2b1e42b3485ded74d93bb98a8a16f60e`. Store submission remains manual.
