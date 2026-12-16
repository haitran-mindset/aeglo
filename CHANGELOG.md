# Changelog

## 1.1.1 — 2026-12-16

- Store standalone Authenticator entries with dedicated `authenticator` type so they stay separate from Home / Passwords.
- Add Edit and Delete actions directly on Authenticator cards, remove OTP progress bars and card Fill button, and compact the toolbar into a single 4-tile row.
- Compact the current-website autofill status card and place Open full vault right before Open browser side panel in the popup header.

## 1.1.0 — 2026-12-15

- Add dedicated Authenticator view with live TOTP codes, countdown, click-to-copy, OTP autofill, manual entry, active-tab QR scanning, and Google Authenticator `otpauth-migration://` batch import.
- Add password-verified QR export for single `otpauth://` accounts and Google Authenticator migration batches from both Authenticator and Item Detail.
- Surface the Open browser side panel button in the popup header for quicker access.

## 1.0.0 — 2026-12-06

- Set the extension release version to 1.0.0. Functionality is unchanged from 0.2.3.

## 0.2.3

- Keep login inputs full width with compact field matching controls in the label row and one contextual HTTPS hint.
- Add per-website Auto/Name/ID matching to custom fields on Login, Card, Identity and Custom items; validate explicit targets before filling and preserve encrypted history.

## 0.2.2

- Fix horizontal overflow in onboarding popup artwork.
- Move Auto/Name/ID matching beside login fields and support removing/readding Username or Password. Removed fields are skipped by toolbar and inline autofill.
- Refresh inline account rows with larger SVG icons and improve This website item icons.

## 0.2.1 — 2026-12-04

English-only presentation: translate the remaining Vietnamese product specification and delivery report; display dates consistently in English using the local timezone, with ISO 8601 retained across item details, timeline, security tools and backup status. Keep the stored dateFormat preference compatible and preserve vault data. Add English-format unit checks and a Vietnamese-browser-locale regression scenario.

## 0.2.0 — 2026-12-03

Custom discovery: added a + Custom category tile that opens the Custom item editor, plus category icons in the Item type menu and selected value. Five tiles fit popup/panel layouts; accessible text and keyboard navigation are preserved.

Item lifecycle (2026-12-04): removed the popup Developer shortcut; added encrypted nonrecursive item versions, password-verified restore, configurable 5/10/20 version and 30/90/180-day retention, reusable Custom Item Templates, and backend-owned 30-day Trash cleanup while unlocked/on unlock. Encrypted backups/moves preserve versions/definitions. Template deletion leaves instance values intact; database cleanup does not erase older backups.

Expansion (2026-12-04): descriptive Settings/Data & Backup layout; isolated inline account menu with keyboard selection and document/session binding; Browser Side Panel; master-password verification for permanent item deletion and Developer access; bounded encrypted Security Activity; active Vault Integrity Check; six Developer templates with Project/Environment filters, expiry labels and verified quick copy. Added sidePanel permission and restricted inline.html web-accessible resource; no dependencies or mandatory website permissions added.

Settings redesign (2026-12-04): grouped responsive preferences with themed native-checkbox switches, vault summary, section icons and borderless selects. Shared local file picker replaces browser file inputs for Import, Restore and TOTP QR, with filenames, format hints, busy state and same-file retry.

Added encrypted per-origin Login autofill mapping by literal input ID/name, optional automatic counterpart detection, and secret-free Test mapping. Invalid or ambiguous explicit targets fail before writes.

Autofill priorities 1/2/4: popup defaults to exact-site active login matches with All items fallback; website-access enablement is separate from autosave preference; shared pending/temporary success/error feedback for login/OTP/personal/generated fills. Original sender, origin, session, document and no-submit boundaries remain unchanged. No new inline dropdown.

Favorites/list refinement: visible All items/Favorites shortcuts with starred count in popup, clear empty-state guidance, stronger item titles and category-only row subtitles; usernames remain in details and searchable.

Copy/tools continuation: shared copy buttons show a Check for two seconds, then restore Copy; no visible copied-success prose. Added cleanup, stale-result invalidation and clipboard failure feedback. Redesigned Generator and Security with local findings/entropy, and segmented master-password length guidance.

Form refinement: borderless row action menu, stronger item-count badge, lower footer navigation without active underline, and labelled two-row custom-field cards with consistent editor inputs. Existing field values, types, validation and keyboard focus behavior are preserved.

Layout continuation: header, middle scroll pane and footer are independent flex siblings. Scrollbar is limited to content, uses a muted gold palette, selectors are borderless with shadows/focus rings, and footer side arcs are lower.

Detail continuation: grouped item information and identity card, row-level shadcn Edit/Delete menu, curved footer with central add-button cradle, explicit autofill website context and styled secret-free input launcher. Trash deletion still requires confirmation.

Header continuation: sticky popup/dashboard header, combined brand/vault switch, grouped actions and theme-aware slim scrollbars; fixed popup flex sizing so sticky positioning survives deep scrolling.

UI continuation: shadcn/Radix selects across item editing, settings, import/restore, filters and vault selection. Compact editor adds separate website rows, optional TOTP/custom-field/notes/organization sections, a designed QR import button, folder selector with creation, tag chips and favorite star. Populated sections reopen when editing; data remains intact when collapsed. Added popup keyboard, dropdown bounds and persistence E2E coverage.

English-only scope. Expanded Bitwarden login/note/card/identity and vendor CSV imports with preservation notices and stricter parsing. Added navigation-bound autofill, ancestor visibility checks, stale-wrapper write/delete protection, invalidated response rejection, safer import file handling, accessible select labels, vault-selector recovery after deletion and bounded list pagination. Added broader product/form/failure/restart tests, a reproducible 10,000-item benchmark and a manual OS CI matrix. Release still requires independent security and platform review.

## 0.1.0 — 2026-12-03

First implementation from an empty workspace. Added local encrypted vaults, Argon2id/AES-GCM key hierarchy, memory-only sessions, trusted message routing, revision-checked persistence, eight item types, popup/dashboard, typed fields, local generator/TOTP/security review, explicit HTTPS autofill, opt-in capture, encrypted backup/restore and bounded import/export. Added synthetic automated tests and security/release documentation.

This is a development release for review. No store publication or independent security certification is claimed.
