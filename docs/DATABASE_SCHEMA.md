# Database schema

Dexie database `aeglo`, schema version 1:

| Store  | Primary key | Value                            | Plaintext indexes |
| ------ | ----------- | -------------------------------- | ----------------- |
| vaults | id          | versioned authenticated Envelope | id only           |

No unused folders/tags/history/preferences stores are created. These entities live inside the encrypted snapshot. There is no persistent search index.

Writes validate schemas, encrypt first, then perform an IndexedDB read/write transaction with an expected revision. A stale revision rejects the write instead of silently overwriting a newer vault. Inserts reject an existing ID. Cross-vault moves use one transaction after both outputs are encrypted. Deletes require reauthentication; item permanent deletion is allowed only from trash and confirmed in UI.

First launch initializes an empty database. Schema v1 is the only implemented storage version; future migrations must be explicit, transactional and preserve existing data. There is no reset-on-error recovery path. Quota or corruption errors leave existing data intact and show a sanitized failure. Users should retain independently stored authenticated backups.

Leakage: number of vaults, UUIDs, format/revision, KDF salt/cost, nonces, encrypted byte sizes and update patterns. Item count is encrypted but may be inferred approximately from ciphertext size. Permanent deletion cannot guarantee physical erasure from SSD/browser caches/backups.

Version 0.2.0 retains schema and encrypted format v1. Compare-and-swap checks revision plus wrapped-key IV/ciphertext and data IV, including deletion. Injected quota, transaction rollback, failed rewrap, corrupt envelope and schema-v1 reopen cases are tested; physical disk recovery and future schema upgrades remain unverified.

## Optional login mappings

Login items may contain `autofillMappings` (up to 30), each with a unique canonical HTTPS `origin` present in the item's URLs and optional `username`/`password` rules `{by: "id" | "name", value: string}`. At least one rule is required per mapping. This metadata stays inside the encrypted snapshot. Existing records without the property remain valid; no IndexedDB migration is needed.

VaultData may include optional `activity`, a maximum of 200 strict action-enum/timestamp records encrypted in the snapshot. No extra plaintext stores are created. Developer templates reuse existing `fields`; Project/Environment/Secret type/Expiration date are data in the encrypted item. Existing snapshots without activity remain valid. Older strict-schema builds may reject newer snapshots containing activity; restore with the current build.

## Item lifecycle data

Optional item fields: `history` (max 20 `{id, at, changes, snapshot}` entries; snapshots strictly exclude history), `trashedAt`, `templateId`, and `templateName`. Snapshot records validate the normal item data but cannot nest versions. `templates` is an optional VaultData array (max 50) of `{id, name, fields: [{name, kind}]}` definitions, each with 1–50 distinct field names. Settings add historyLimit (5/10/20, default10) and historyRetentionDays (30/90/180, default90). All are encrypted; IndexedDB/envelope versions remain v1 and old records parse without the optional fields. Older strict-schema builds may reject newly written preferences/records; restore using this build.

No plaintext history/template/trash store is added. Restore-version preserves current lifecycle/identity. Backup and cross-vault movement retain version data; template collisions on merge get separate identities. Logical deletion cannot erase older independent backup files.
