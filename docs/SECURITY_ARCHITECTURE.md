# Security architecture

## Key hierarchy

Master password → Argon2id v19 (64 MiB, three iterations, one lane, fresh 128-bit salt) → non-extractable AES-256 KEK → authenticated unwrap of random 256-bit vault key → authenticated vault snapshot.

The KEK protects only the vault key. Web Crypto imports both keys as non-extractable; temporary raw byte buffers are zeroed in finally blocks. A master password change authenticates the current snapshot and rewraps the same random vault key using a fresh salt/nonce. It does not decrypt/re-encrypt every item. Transaction failure leaves the old envelope intact. Old backups retain their old password; a password change does not revoke them.

Imported KDF parameters are schema-validated before allocation: memory 64–128 MiB, iterations 3–6, one lane. No weaker fallback. Limits prevent unbounded KDF resource requests. A master password requires at least 14 characters with simple repeated/common pattern rejection; the length meter is not a password-entropy estimate.

Parameters follow the memory-constrained recommendation in [RFC 9106](https://www.rfc-editor.org/rfc/rfc9106.html) and exceed the baseline documented by [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Device-wide performance tuning is still required; do not silently reduce parameters.

## Encryption and persistence

AES-256-GCM uses a fresh random 96-bit nonce and a 128-bit authentication tag for every encryption. AAD binds purpose, version, vault ID and KDF parameters or snapshot revision. JSON is parsed and validated only after authentication. All meaningful vault data, including preferences and names, is encrypted. IndexedDB stores only complete envelopes. There is no plaintext search index, plaintext credential-history store, plaintext event logger, localStorage secret or chrome.storage key cache.

## Authorization

Only the extension's exact ID and popup/vault/options paths can use the privileged router. The protocol compares both protocol and hostname, avoiding opaque-origin comparisons. Runtime Zod schemas reject unknown keys and unsupported operations. Content-script senders require the extension ID, browser-supplied tab/frame/URL, active HTTPS origin where relevant, and main frame. No externally_connectable API exists.

Trusted views receive an ephemeral random session token. Protected requests must match it; switching or re-unlocking invalidates old tokens. User-initiated autofill validates the active tab, exact saved origin, current session after awaits, and expected document URL inside the isolated main frame. Only selected field values are injected. Personal fields require explicit trusted confirmation. Password generation may fill only explicit new-password fields. No auto-submit.

## Session and secret lifetime

Session keys and plaintext live in worker memory only. Manual/idle/expiry lock, view notifications and fail-closed worker restarts are implemented. A three-second metadata poll is a view synchronization mechanism while the UI is open, not a background keepalive. Sensitive operation reauthentication is required for master-password change, deletion, encrypted backup, plaintext export and replace/merge restore.

Multi-step usernames are held in a bounded 32-tab same-origin memory map with two-minute validity. Temporary captured credentials are limited to one submission and a two-minute validity window, cleared on lock, tab close, incompatible navigation or expiry checks. Alarm cleanup may lag the deadline by up to an alarm interval; expired captures cannot be saved. They are never persisted pending approval. Capture is evidence of submission, not successful login.

Local failed authentication attempts use exponential backoff capped at 60 seconds. This is not protection against offline database cracking; attempts reset on worker restart. Injected data already dispatched to the browser cannot reliably be recalled by a simultaneous lock.

## Review status

Automated crypto/security tests and two internal static review passes exist. These are not an independent cryptographic audit. Remaining release gates include external review, browser/platform testing, real-site compatibility, malicious-document race stress tests, full accessibility review and low-resource/browser benchmarks. See RELEASE_CHECKLIST.md.

## 0.2.0 integrity hardening

Writes and deletion compare the current revision and wrapped-key/ciphertext version, preventing cached sessions from undoing a master-password rewrap. Secret-bearing injection targets the browser-issued document ID obtained by a secret-free probe; current tab/origin/session are rechecked. UI transport rejects late sensitive state/export/backup responses after generation invalidation. Host permission removal clears transient capture state; capture rechecks the actual host grant. These boundaries have automated regression tests; native permission-consent flows still require manual verification.

## Manual mapping and preview

Saved ID/name rules use literal attribute comparisons, never user-supplied CSS. Rules are bound to an exact HTTPS origin and valid Login URLs. Candidate scans remain bounded and fail closed if truncated. Configured fields must resolve uniquely to visible, writable inputs of the permitted types; paired fields share form and root. All configured fields are validated before any value is written, with no fallback from an invalid explicit rule. Existing sender, session, tab, origin and browser-issued document guards remain active.

The private authenticated `preview-mapping` request carries only mapping metadata. It highlights configured inputs with a finite animation, sends no credentials, dispatches no input/change events, and does not submit or mutate the saved item.

## Security Activity, integrity and sensitive verification

`activity` is optional encrypted vault data, capped at 200 strict `{kind, at}` records. Only known action enums and timestamps are stored: no item IDs/titles, URLs, usernames, passwords or arbitrary errors. It records completed vault mutations and selected successful security operations, not all failed attempts or synchronous lock events. Encrypted backups include this history; it is not an append-only/tamper-proof audit trail.

Integrity Check reads the persisted active envelope, refuses a changed envelope, authenticates AES-GCM ciphertext with the current vault key, and validates the decrypted schema. The successful check is recorded as a new encrypted event. Authentication failure does not overwrite or repair stored data. An older valid vault restored before unlocking cannot be distinguished without a trusted external revision anchor. Backup-file checks and disk-health checks are outside scope. Optimistic writes compare ciphertext, wrapper and KDF as well as revision/nonces.

Permanent item deletion requires trash status and a current master password in background. Export, backup, password change and destructive vault operations keep existing background verification/throttling. Developer detail, quick copy and existing-item edit require a second password verification before mounting content in that view. This is user-action verification inside an already authenticated extension UI; unlocked data is already available to that trusted UI process, so this is not a separate encryption boundary or protection from a compromised extension. Access resets when the view closes or the session locks.

Inline iframe access never grants `state`, `export`, or any private UI transport method. Only `inline.html` is exposed, and account metadata stays in the extension iframe. The isolated anchor/menu check reduces hidden-overlay abuse; users can still deliberately approve filling a malicious visible website, which can read the filled values.

## Item versions, templates and retention

Optional item `history` contains at most 20 nonrecursive snapshots with enum change categories and timestamps, inside the same AES-GCM snapshot as current secrets. Backend content comparison creates versions and ignores caller-provided history on existing-item updates. Autofill/last-used-only writes do not create a version. Preferences retain at most 5/10/20 versions for 30/90/180 days (defaults 10/90). Version restoration validates stored content, re-verifies the master password, preserves current item identity/lifecycle and captures the current content as another version. Timeline rows never render old secret values. Item history is not an immutable audit trail.

Template definitions are strict name/type structures, encrypted with the vault; no default values, executable code or dynamic validation scripts are supported. Applying definitions never deletes instance values, and deleting definitions does not delete instances.

Backend-owned `trashedAt` starts on transition into Trash and does not reset on favorite/edit/repeated Trash updates. Legacy Trash anchors to updatedAt. Cleanup removes expired Trash items with their histories after 30 days, during unlocked maintenance or the next unlock. It cannot operate on locked ciphertext without the vault key. Writes remain encrypted/optimistically versioned/atomic; failed cleanup does not silently discard in-memory data. Manual permanent deletion remains password-verified. Old backup files, disk journals and physical media are unaffected by logical deletion.
