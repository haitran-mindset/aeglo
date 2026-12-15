# Architecture

## Audit and decisions

The workspace was empty on 2026-12-03: no existing source, Git repository, database, build, tests or local brand assets. There was no preexisting behavior/data to migrate. The full supplied product specification is preserved in PRODUCT_SPECIFICATION.md.

WXT 0.21.5 generates Chromium Manifest V3. React 19 with strict TypeScript renders private extension views: `popup.html`, `vault.html` and `sidepanel.html`; the restricted `inline.html` account menu uses a small separate DOM renderer. Tailwind v4 is configured; the explicit visual system is in `ui/styles.css`. Local Inter fonts, Lucide icons and Radix dialogs provide typography, controls and accessible focus management. React state is scoped to views; no sensitive state is persisted through a UI store. Unneeded Zustand was removed.

## Trust and data flow

```text
Extension popup / vault
  → typed request + ephemeral session token
  → sender/path/schema validation in background
  → serialized VaultService operation
  → Web Crypto + Argon2id
  → atomic encrypted IndexedDB snapshot

Optional per-site content script
  → bounded submission capture, top-frame sender validation
  → temporary background pending value
  → user confirmation in extension UI
  → encrypted item write

Trusted explicit fill request
  → active tab + HTTPS exact-origin + session checks
  → isolated top-frame function with exact expected document URL
  → visible unambiguous form fields, no submit
```

`core/` has no React dependency. UI never receives raw encryption keys. Content scripts cannot read the database through privileged messages and cannot obtain full vault state. A compromised extension UI/runtime is beyond this boundary.

## Storage choice

A vault is a single authenticated encrypted snapshot rather than separate encrypted item rows. This binds the entire item set to one GCM tag, making backup removal/reordering/tampering detectable. Writes use IndexedDB transactions and revision checks. Cross-vault moves encrypt both snapshots before one transaction replaces source and destination.

The tradeoff is whole-vault decryption on unlock and whole-vault encryption on mutation. Current limits are 10,000 items and 12 MiB serialized plaintext per vault. Separate encrypted record tables would require a new version, an authenticated manifest and measured migration design. Do not change this casually.

## Sessions and concurrency

One vault is unlocked per background worker. Each session has a new random token, a non-extractable CryptoKey, plaintext data and expiry. Protected UI requests must carry the current token; stale tabs cannot mutate a newly opened vault. Runtime ports notify trusted views of session changes; ports do not send keep-alive heartbeats. Polling while UI is open checks token/revision metadata; snapshots are fetched only after changes.

The operation queue keeps only completion promises, never response plaintext. Idle/manual lock clears session and pending data. Alarm checks and every protected operation enforce expiry. Worker/browser restart discards session; no key is stored in any storage API. UI disconnect handling clears secret references. JavaScript memory erasure cannot be guaranteed.

## Browser features

Main-frame HTTPS only. Exact origin includes scheme, IDN normalization and port; no registrable-domain matching is offered, so no public suffix guessing is needed. Unknown/ambiguous forms fail closed. Open Shadow DOM is bounded to 50 roots/2,000 inputs; closed Shadow DOM and cross-origin iframes are unsupported.

The inline shadow-root launcher opens a restricted extension-origin iframe. Account titles and IDs are returned only to that iframe, never to the website/content script; username/password values stay in background until document-bound injection. Alt+ArrowDown opens it from an eligible field; arrow keys, Home/End, Enter and Escape navigate/select/close. OTP and new-password launchers retain the popup workflow. Capture uses delegated submit/focus events, so dynamic forms do not require an unbounded MutationObserver. No keystroke logging or automatic submit exists.

## 0.2.0 continuation

Vendor decoding lives in core/imports with a shared validation/preview builder; portability owns strict bounded CSV and Aeglo JSON parsing. The background remains the only session/key owner. browser-fill binds secret injection to a probed document ID. UI transport invalidates late sensitive responses across session generation changes. Pagination caps vault/security DOM rows at 100 while filtering and bulk operations still use the full result set. No backend, network sync or i18n layer was added.

## Side panel and inline menu boundaries

`sidepanel.html` is a top-level trusted view sharing the normal session and compact UI, with viewport height/width instead of popup dimensions. Open it with the popup header or Settings user-gesture action; the toolbar keeps its popup. Chrome's [Side Panel API](https://developer.chrome.com/docs/extensions/reference/api/sidePanel) requires the `sidePanel` permission.

Active-tab QR scanning (`capture-tab-qr`) captures the visible tab image only on explicit user click using `activeTab`, decodes the QR locally via `jsqr`, and zeroes the pixel buffer immediately. Exporting 2FA secrets as QR codes (`verify-totp-export`) requires master-password reauthentication before rendering `otpauth://` or `otpauth-migration://` payloads.

Only `inline.html` is web-accessible on HTTPS sites. Extension CSP permits HTTPS frame ancestors for this menu; private views remain outside web-accessible resources and reject non-top-frame senders. The inline handler is a separate strict protocol, not an authenticated private-view endpoint. Contexts bind exact URL/origin, tab, top-document identity, session, the first inline-frame document and a two-minute expiry. Up to eight title/ID records are shown; no secret values are returned. Before filling, the anchor must still be visible and in the same form/root, the menu must be visible/unobscured, and the browser-issued document ID must match. Lock/context change removes cached account metadata.

Developer metadata uses existing encrypted fields (Secret type, Project, Environment, Expiration date); six templates retain previously entered fields when switching. No environment execution, shell interpolation, external secret sync or automatic recovery-code consumption is added.
