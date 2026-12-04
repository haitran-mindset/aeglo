# Aeglo Implementation Plan

Goal: implement the supplied extension-only product specification in priority order.
Architecture: React views call a validated background message router; a memory-only session owns non-extractable AES keys; Dexie persists authenticated encrypted vault snapshots.
Tech stack: WXT MV3, React, TypeScript strict, Dexie, Web Crypto, hash-wasm Argon2id, Zod, Vitest, Playwright.
Spec: PRODUCT_SPECIFICATION.md.

Audit: the workspace was empty on 2026-12-03, without Git metadata, source, assets, dependencies, or tests. All features were initially Missing. Reference images are supplied in conversation; no local bitmap paths exist.

- [x] Phase 1: initialize WXT; implement Argon2id (64 MiB, 3 iterations, parallelism 1), random vault key, AES-GCM wrapping, versioned authenticated snapshots, IndexedDB, lock/session and verified encrypted restore. Test wrong password, ciphertext tampering, KDF bounds, transactional persistence and lock access.
- [x] Phase 2: typed item CRUD, custom fields, categories, favorites, archive/trash, folders/tags, sorting, multi-vault and bulk actions. Test data preservation and invalid input.
- [x] Phase 3: build onboarding/unlock, compact popup, full-page vault, actual empty/error/loading states, accessible dialogs, theme preferences and security settings.
- [x] Phase 4: implement explicit user-triggered current-tab autofill with HTTPS exact-origin, main-frame and navigation validation; optional per-site autosave permission. Test malicious senders, stale requests and domain spoofing.
- [x] Phase 5: secure password/PIN/passphrase generator, RFC 6238 TOTP and transparent local security analysis.
- [x] Phase 6: validated bounded imports, reauthenticated exports, encrypted backup/merge/replace restore and integrity validation.
- [x] Phase 7: multi-vault and extended secret types; document passkey restrictions without an unverified production control.
- [ ] Phase 8: run lint/typecheck/unit/integration/security/E2E/build and inspect packaged CSP/assets/permissions. Record actual outcomes and gaps in FEATURE_MATRIX.md and TESTING.md. No publish, push or commit.

Each implementation group is verified before dependent integration. No mock production data, remote requests, native app, plaintext persistence or weakening fallback. Any incomplete requirement is recorded explicitly.

## Completion checkpoint (2026-12-03)

Phases 1–7 have integrated working implementations for their principal deliverables. Checked boxes mean those implementation groups were delivered, not that every detail of the master specification is complete. FEATURE_MATRIX.md lists partial vendor support, platform-dependent exclusions and incomplete tests explicitly. Phase 8 has local build/test/audit/package evidence but remains open for independent review, cross-platform coverage, full accessibility, licensing and release approval. No automatic commit, push or publication.

Continuation: see REMAINING_WORK_PLAN.md. UI is English-only by user instruction; multilingual work is outside the remaining scope.

Continuation completed locally: expanded import adapters, storage/fill/transport hardening, 79 core tests, expanded 22-scenario browser suite, 100-row pagination, synthetic 10,000-record benchmark and manual multi-OS/channel CI. Current channel results and release gates are authoritative in BROWSER_RESULTS.json and RELEASE_CHECKLIST.md.
