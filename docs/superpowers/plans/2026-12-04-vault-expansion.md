# Vault expansion implementation plan

Goal: deliver the user's Settings reference layout, inline account menu with keyboard selection, browser side panel, sensitive-action verification, local security activity/integrity checking and Developer Vault organization.

Architecture: keep the existing encrypted snapshot, private view transport and guarded fill. Add an isolated extension iframe for the inline menu, with short-lived background contexts bound to the browser-issued top-document identity. Only titles/IDs reach the iframe; credentials stay in background until guarded injection. No automatic submit. Developer metadata reuses encrypted custom fields; verification gates developer reveal/copy/edit in the authenticated UI. Permanent deletion is reauthenticated in background. Activity is a bounded enum/timestamp list inside encrypted vault data, not a tamper-proof audit trail. Integrity authenticates persisted ciphertext and validates schema, and does not promise rollback detection or physical storage repair.

Tech stack: existing WXT, React, Zod, Web Crypto, shadcn selectors; no dependency additions.

- [x] Settings reference: full-width section headings, descriptive rows, Data & Backup summary and primary backup action.
- [x] Security: bounded encrypted events; persisted ciphertext integrity; reauthentication for permanent item deletion and developer access; UI and focused unit coverage.
- [x] Developer Vault: structured templates for six secret kinds, Project/Environment filters, expiration status and verified access.
- [x] Side panel: extension entrypoint, trusted view allowlist, user-gesture open action, independent scroll behavior.
- [x] Inline menu: resource/transport boundary, top-document/session binding, capped account metadata, keyboard navigation and failure states.
- [x] Verification: type/lint/format, core regression, focused real-extension E2E, production build/bundle, static review and delivery evidence.

No Git operations, deployment or publishing. Native side-panel browser chrome and OS-idle remain manual checks when unavailable in headless fixtures.
