# Threat model

Assets: master passwords, vault/KEK keys, passwords, personal/card/developer information, TOTP secrets, backups and session authorization. Trust boundaries: extension UI ↔ worker; website/content script ↔ worker; worker ↔ browser storage; backup files ↔ parsers; packaged dependencies ↔ runtime.

| Scenario | Implemented mitigation | Residual risk |
|---|---|---|
| Stolen profile/database | Argon2id, random key, full authenticated encryption, no persisted session key | Offline guessing depends on master password; ciphertext metadata leaks |
| Offline cracking | 64 MiB/3-pass Argon2id, random salts, no weak fallback | Local throttle cannot stop an offline attacker |
| Malicious website / iframe | HTTPS exact origin, top-frame only, explicit trusted selection, visible inputs, expected document URL | A user can approve sharing with a malicious visible site; same-origin compromise sees filled values |
| Compromised content script | No vault state/key API, browser-derived sender checks, bounded capture, explicit trusted save | Can fabricate a candidate capture or request popup; cannot be treated as fully trusted |
| Navigation/session race | Recheck session after awaits, fresh per-unlock tokens, document URL check, serialized requests | Already-dispatched injection cannot be recalled; same-URL document replacement needs further stress testing |
| Backup tampering / malicious import | AEAD authentication before restore, bounded format/KDF limits, strict schemas, preview, transaction | Entire valid backup replay/rollback is not detected; imported files may themselves expose secrets |
| XSS / prototype pollution | React text rendering, no innerHTML/eval, strict schemas, null-prototype field maps, CSP | Extension UI compromise/update compromise defeats the trusted boundary |
| Clipboard exposure | Explicit copy only, no read access or destructive timed overwrite | Other apps/history can copy data; no claim of secure clipboard erase |
| Session hijack | Memory-only non-extractable key, timeout/idle/manual lock, session token, no storage.session keys | Malicious extension/browser/runtime/OS with sufficient access can inspect memory/UI |
| Supply-chain/update compromise | Lockfile, bundled executable code, dependency audit, no remote scripts | Audit does not detect all malicious package/update code; release provenance review remains |
| Data loss | Authenticated export/preview/restore, atomic writes, separate backup reminder | Uninstall/profile deletion/device failure can destroy local data without a backup |

No claim of protection against a compromised browser, extension runtime or OS. JavaScript/GC cannot guarantee complete secret erasure. TOTP and passwords in one vault reduce factor independence. Backups are user-managed, with no account reset, cloud fallback or hidden recovery mechanism.
