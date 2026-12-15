# Aeglo — Privacy is golden.

Local-first Chromium extension for encrypted passwords and secrets. No account, backend, desktop app, telemetry, or cloud synchronization.

**Status:** working development build, not approved for production release. See [feature matrix](docs/FEATURE_MATRIX.md), [test evidence](docs/TESTING.md), and [release checklist](docs/RELEASE_CHECKLIST.md). Independent security review is still required before using important real secrets.

## Run and install

Requires Node.js 24+ and pnpm 12 (developed with Node 24.19.0 / pnpm 12.5.1).

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm check:bundle
```

Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select `.output/chrome-mv3`. Pin Aeglo, create a vault, and keep an encrypted backup somewhere independent of the browser profile. Use synthetic credentials until the release gates are satisfied.

```sh
pnpm dev                  # extension development workflow
pnpm exec playwright install chromium
pnpm test:e2e             # isolated Chromium profile and local synthetic fixtures
pnpm zip                  # creates a ZIP; does not publish
pnpm format:check
```

`Alt+Shift+A` opens account selection; `Alt+Shift+V` opens the full vault. Change shortcuts at `chrome://extensions/shortcuts`. Autofill needs an exact HTTPS origin. Website integration is enabled per site through **Enable Aeglo on this site** in the popup. This does not change **Offer to save submitted logins** in Settings; submissions are never persisted without confirmation. The popup initially shows exact-site login matches with an **All items** escape. Autofill buttons show pending, a temporary **Filled** check, or an actionable error; filling does not submit or prove login success.

## What is implemented

- Independent vaults with master passwords, Argon2id, random AES-256 vault keys, authenticated encryption, lock and fail-closed worker restarts.
- Encrypted IndexedDB, typed item CRUD, eight secret types, custom fields, favorites, folders, tags, archive/trash, bulk operations, and atomic moves between vaults.
- 400×600 popup and full-page vault; onboarding, unlock, local search, generator, local security checks, settings, light/dark/system themes.
- Explicit top-frame autofill, OTP and new-password filling; optional per-site submission capture and trusted save/update confirmation.
- Random password/PIN/passphrase generator; dedicated Authenticator view with RFC 6238 TOTP, live countdown, active-tab QR scanning, Google Authenticator `otpauth-migration://` batch import, and password-verified QR export.
- Authenticated encrypted backups, preview/new/merge/replace restore, bounded JSON/CSV imports, reauthenticated plaintext exports with CSV formula protection.

Feature-specific verification and limitations are listed in the matrix. In particular, passkeys, advanced import containers and broad real-site/browser compatibility are not claimed.

## Data and security

Vault names, item contents, URLs, titles, credentials, tags, folders, and preferences are inside the encrypted snapshot. Persistent plaintext consists of vault IDs, revision and format numbers, salts, KDF parameters, nonces and ciphertext sizes. Each unlocked vault has a separate non-extractable in-memory key. Browser/worker restarts require unlocking again. Removing the extension or profile can destroy local data. There is no master-password reset.

See [architecture](docs/ARCHITECTURE.md), [cryptographic format](docs/CRYPTOGRAPHIC_FORMAT.md), [threat model](docs/THREAT_MODEL.md), [privacy policy](docs/PRIVACY_POLICY.md), and [user guide](docs/USER_GUIDE.md).

The repository was initially empty. Conversation reference artwork has been represented with local SVG/CSS shield and dune motifs; supplied original bitmap assets were not present as workspace files. No remote font, favicon, image or script service is used.

No application license has been selected by the owner. Dependency license information is generated separately. No commit, push or publication is performed by the build workflow.

## 0.2.0 continuation

UI remains English-only by request. Added strict vendor import previews (including Bitwarden cards/identities), storage/session hardening, document-bound autofill, 100-row pagination and expanded product/failure tests. See [delivery report](docs/FINAL_DELIVERY_REPORT.md), [test evidence](docs/TESTING.md) and [performance results](docs/PERFORMANCE_RESULTS.json). Run `pnpm benchmark` for a local synthetic benchmark. The manual-only CI workflow prepares three OS targets and selectable Chromium/Chrome/Edge; no remote run or publication has been performed.

The compact item editor uses shadcn/ui selectors and optional sections, individual website rows, folder selection/creation, tag chips and a favorite star. Existing item data opens the relevant advanced section on edit. Reload the unpacked extension after rebuilding to use the updated UI.

## Manual autofill mapping

Login items support **Advanced autofill** rules for unusual field names. See [the user guide](docs/USER_GUIDE.md#advanced-autofill) for per-website ID/name mapping and the secret-free Test mapping action.

## Developer and security tools

Developer Vault provides API Key, Access Token, Database Credentials, Environment Variables, JSON Secrets and Recovery Codes templates, with Project/Environment filters and expiry labels. Reveal, copy and existing-item edit require master-password verification for that view. Permanent item deletion requires a master password in background.

Security contains a persisted Vault Integrity Check and up to 200 encrypted Security Activity entries containing only action enums and timestamps. These do not provide rollback detection, repair, or a tamper-proof audit trail. Open Browser Side Panel directly from the popup header or Settings → Browser integration. On enabled HTTPS login pages, click the field launcher or press Alt+ArrowDown for inline account selection; use arrow keys, Enter and Escape. No automatic submit is performed. See [the user guide](docs/USER_GUIDE.md) for scope and usage.

## Item history, templates and Trash

Item details → Vault Timeline lists encrypted previous versions and restores a selected version after master-password verification. Defaults are 10 versions per item and 90 days; Settings → Item history & templates offers 5/10/20 versions and 30/90/180 days. Last-used-only updates do not create versions. History starts with changes made by this build; earlier versions cannot be reconstructed.

Settings → Custom Item Templates manages reusable field names and text/secret/URL/date types. Choose Custom secret → Item template when creating an instance. Template edits/deletion do not automatically alter existing items. Encrypted backups preserve definitions and histories; Aeglo JSON preserves item histories and instance fields, while CSV preserves neither history nor definitions.

Delete moves an item to encrypted Trash. Restore before 30 days or Delete permanently with password verification. Expired Trash is cleaned while unlocked or on the next unlock; changing a favorite or re-trashing the same item does not reset its deadline. Deleting database records does not erase older backups or guarantee physical erasure. Developer remains available in the category filter/sidebar; its popup shortcut is removed.

## Interface language

The interface and project documentation use English. Dates use English labels in the local timezone, or ISO 8601 when selected in Settings. The stored `locale` preference remains compatible and is displayed as English (local time). User-entered item values are preserved without translation. Version 0.2.1 provides the English presentation update.
