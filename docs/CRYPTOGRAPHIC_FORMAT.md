# Cryptographic format v1

The `.aeglo` backup is UTF-8 JSON containing exactly:

- `format: "aeglo"`, `version: 1`.
- `id`: random UUID; `revision`: positive safe integer.
- `kdf`: `algorithm: "argon2id"`, `version: 19`, memory in KiB, iterations, parallelism and base64 16-byte salt.
- `wrappedKey`: base64 12-byte `iv` and base64 GCM `ciphertext` (32 raw key bytes + tag).
- `data`: base64 12-byte `iv` and base64 GCM `ciphertext` (UTF-8 serialized VaultData + tag).

Web Crypto GCM ciphertext includes the authentication tag. Encoding is canonical JSON stringification of explicit AAD arrays, not the source JSON object order:

```text
wrap AAD = ["aeglo",1,"vault-key",id,algorithm,kdfVersion,memory,iterations,parallelism,salt]
data AAD = ["aeglo",1,"vault-data",id,revision]
```

VaultData contains schema version, encrypted vault name, every typed item, custom fields, timestamps and preferences. All arrays are inside the authenticated snapshot; deleting or replacing individual plaintext entries requires successful authentication and encryption. A metadata-valid backup whose ciphertext or bound metadata was modified is rejected.

Limits: 20 MiB total backup/import file, 12 MiB serialized vault plaintext, 10,000 items. KDF constraints and schema bounds are in `core/schema.ts`. Unknown fields, duplicate item IDs and unknown versions fail closed. No automatic format migration exists yet because v1 is the first format.

Restore authenticates first. New restore creates independent randomness and a new vault ID. Merge keeps both item sets with new IDs. Replace reencrypts imported contents under the authenticated destination's existing key/ID; it does not adopt the source master password. Transactions protect the destination on failure.

Encrypted backups do not prevent rollback of an entire previously valid backup/profile or deletion by an attacker with filesystem access. There is no server/secure hardware monotonic counter. An old backup continues to unlock with its old password after the live vault password changes.

Version 0.2.0 does not change encrypted format v1, KDF parameters or IndexedDB schema. Import adapters preserve source dates where supplied; transactional persistence still authenticates the entire snapshot.

Login `autofillMappings` are optional encrypted item data. The envelope and database versions remain unchanged, and current code accepts older records without mappings. Older application builds with strict item schemas may reject records containing this new property; use the current build when restoring such backups.

Item versions, template definitions and Trash timestamps are optional encrypted snapshot data; history uses nonrecursive validated item snapshots. The envelope/AAD/KDF remain unchanged. The current build accepts older files without lifecycle fields, but older strict-schema builds may reject files written with the new fields/preferences. Encrypted backups contain retained historical secrets; reauthenticated plaintext JSON exports also contain those retained versions.
