# Chrome Web Store submission — Aeglo 1.1.1

Prepared 2026-12-04. Submission requires the owner's signed-in publisher account. This document is a ready-to-review listing draft, not a claim of approval or independent security certification.

## Listing

Name: Aeglo — Password Manager & 2FA

Short description: Local-first encrypted passwords and secrets. No account, cloud, or tracking.

Category: Privacy & Security.

Language: English.

Website: https://github.com/haitran-mindset/aeglo

Support: https://github.com/haitran-mindset/aeglo/issues

Privacy policy: https://github.com/haitran-mindset/aeglo/blob/main/docs/PRIVACY_POLICY.md

### Detailed description

Keep passwords and everyday secrets in a local encrypted vault, with no account service, cloud sync, analytics or tracking.

Aeglo includes:
- Passwords, secure notes, cards, identities, developer secrets and custom items.
- Folders, tags, favorites, search and reusable Custom Item Templates.
- Password/passphrase/PIN generation and saved authenticator codes.
- User-selected autofill for exact HTTPS websites, with a keyboard-accessible inline account menu. Filling never submits the form.
- Optional, per-website offers to save submitted logins, always requiring confirmation.
- Built-in Authenticator with live TOTP codes, active-tab QR scanning, Google Authenticator batch import (`otpauth-migration://`), and password-verified QR export.
- Browser Side Panel (accessible from the popup header or Settings), encrypted backup/restore and JSON/CSV import/export.
- Encrypted item versions with verified restore, configurable retention and a 30-day Trash lifecycle.
- Local Security Activity metadata and an encrypted vault integrity check.

Aeglo uses Argon2id and AES-256-GCM with locally bundled code. Your master password cannot be reset or recovered. Keep an independent encrypted backup. Plaintext exports include readable secrets and retained versions; CSV supports login items only.

This is an early release. Compatibility depends on website form structure; closed shadow roots and website iframes are not supported. Integrity checking does not provide rollback detection or repair. Deleting current data does not erase old backup files. Independent security review and broader real-world compatibility testing have not been completed.

## Single purpose

Manage a user's local encrypted passwords and secrets, including explicit user-initiated autofill, generation, backup and recovery.

## Permission justifications

- activeTab: identify and access the currently selected website following the user's extension interaction.
- scripting: inject guarded autofill into the authorized top document, and install/remove the opted-in website integration.
- alarms: check session expiry and run bounded encrypted history/Trash maintenance while unlocked.
- idle: lock the vault when the system becomes idle, when that setting is enabled.
- clipboardWrite: copy a secret only when the user requests it; clipboardRead is not requested.
- contextMenus: provide user-invoked extension actions from Chrome's context menu.
- sidePanel: display the local vault beside the active website when opened by the user.
- Optional https://*/* host access: users grant individual origins to enable website integration; no website host access is mandatory at install. Login fill is exact-origin, explicit-selection and top-document-bound.

## Privacy declarations to verify in the Dashboard

The extension accesses and stores authentication information locally (passwords, TOTP and tokens), and may store user-entered personal/payment information in identity/card/custom records. It accesses the current website's URL and relevant form contents for requested autofill/save workflows. Local action/time security metadata is encrypted with the vault. These values are not transmitted to the developer or third parties. Autofill intentionally shares selected values with the website, and copies/exports intentionally leave the vault at the user's request.

Use the Dashboard's current definitions to disclose authentication information, personal/payment data, and relevant website content/activity honestly; do not claim that local-only processing means no data is accessed. No advertising, sale, analytics, creditworthiness decisions or unrelated data use occurs. The extension follows the Chrome Web Store User Data Policy, including Limited Use requirements.

No remotely hosted executable code is used. Fonts, WASM, icons and scripts are bundled. No account for a remote service is needed to test Aeglo.

## Reviewer test instructions

1. Pin Aeglo and create a local test vault with a unique master passphrase of at least 14 characters. No external account or credentials are required.
2. Add a synthetic Login with a tester-controlled HTTPS website URL.
3. On that website, open the popup, enable Aeglo for that origin, then focus a login input inside a form.
4. Use the gold launcher or Alt+ArrowDown; arrows select an account, Enter fills and Escape closes. The form does not submit automatically.
5. Settings contains encrypted backup/restore, templates and retention settings; Browser Side Panel can be opened from the popup header or Settings. Developer access, QR secret export and destructive operations ask for the vault's master password.
6. Item details → Vault Timeline displays subsequent saved versions; restoration asks for the test vault's master password.

## Assets and package

Package: `.output/aeglo-1.1.1-chrome.zip` (upload ZIP contents with manifest.json at root, not a ZIP of the project).

Store icon: `public/icon/128.png`.

Ready-to-upload screenshots are in `docs/store/screenshots/`: five 1280×800 RGB JPEGs showing actual light/dark popup UI side by side. Screens: Vault, item editor, Generator, Security and Settings. Original 400×600 popup PNGs are in `raw/`. Screenshots use synthetic demonstration data, never real credentials.

No fee payment, legal account registration, identity verification or developer-agreement acceptance is performed on the owner's behalf. Submit-for-review and public distribution are authorized by the user's request once the publisher account is available; Store review controls actual publication timing.
