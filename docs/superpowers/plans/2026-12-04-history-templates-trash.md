# Item lifecycle implementation plan

Goal: remove the popup Developer shortcut, add encrypted bounded item versions/restoration, custom field templates and a 30-day trash lifecycle.

Architecture: optional nonrecursive item history inside encrypted items; templates and retention preferences inside encrypted VaultData. Backend owns version creation and trash timestamps. Previous snapshots contain no nested history. Restoration preserves current identity/lifecycle and verifies the master password. Cleanup runs on unlock, serialized background maintenance and writes; locked vaults are not decrypted for cleanup. Template changes affect newly applied instances, never existing items automatically.

Defaults: 10 versions, 90-day history retention; Settings offers 5/10/20 versions and 30/90/180 days. Trash retention is fixed at 30 days. Old trash uses its existing updated timestamp as a migration fallback. No old versions can be reconstructed before this feature was installed. Delete permanently remains password-verified; backups are unaffected by database deletion.

- [x] Strict optional schemas, nonrecursive snapshots and encrypted template definitions.
- [x] Backend history/restore, retention, authoritative trash dates and template CRUD.
- [x] Timeline UI, template manager/selector, Settings retention and trash explanation; remove only shortcut.
- [x] Focused lifecycle/security unit and real extension E2E tests; existing regression.
- [x] Static review, build/package checks and concise documentation.

No dependencies, publishing or Git operations.
