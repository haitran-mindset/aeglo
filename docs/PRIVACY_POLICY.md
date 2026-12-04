# Aeglo privacy policy

Effective date: 2026-12-03. This describes the current development build.

Aeglo stores the vault on your device in the browser extension's IndexedDB. Passwords, personal details, notes, URLs, titles and preferences are encrypted. Vault keys and unlocked values are processed locally in memory. There is no account service, server, analytics, advertising, telemetry or cloud synchronization.

Aeglo does not send vault contents, generated passwords, TOTP secrets or search queries to its developer or any third party. Fonts, icons, cryptographic WASM and QR decoding code are bundled. It does not request remote favicons. When you explicitly autofill a website, selected values are shared with that website's form; that website can read the filled values. Opening a saved website follows your browser's normal navigation behavior.

With your optional per-website permission, Aeglo can observe relevant form submissions and offer to save or update a login. It does not record keystrokes or unrelated form contents. A candidate is held temporarily in memory, never automatically persisted, and requires confirmation in trusted extension UI. A form submission is not proof of successful authentication.

Copy actions place values on the system clipboard. Other applications and clipboard history may retain them. Aeglo does not read or automatically overwrite the clipboard. Backups and plaintext exports are downloaded only on request; exported files are managed by you outside the browser vault. Plaintext exports contain readable secrets.

Delete an item by moving it to encrypted Trash; restore it before 30 days or explicitly delete forever after verification. Expired Trash is automatically removed while unlocked or on the next unlock. Delete a vault in Settings after reauthentication. Uninstalling the extension or deleting the profile may remove local data. Neither action guarantees physical erasure from devices or independently retained backups. Keep an encrypted backup; Aeglo cannot reset or recover a forgotten master password.

No data is sold or shared for advertising. Processing is limited to local vault management and explicitly requested browser integration. Browser/OS/runtime compromise is outside the protection this extension can promise.

Before public distribution, the publisher must provide an official privacy-policy URL, publisher identity and a support contact. This repository does not invent a contact address or collect support messages.

Security Activity stores up to 200 action enums and timestamps inside the encrypted vault. It contains no titles, usernames, website URLs or secret values and is not transmitted. The inline menu shows account titles only within an extension-origin iframe, without returning passwords to that iframe or account metadata to page scripts. Browser Side Panel uses the same local vault and permissions.

Retained item versions contain previous sensitive values, encrypted with the current vault. Defaults keep up to 10 versions per item for 90 days, configurable in Settings. Cleanup removes retained versions from the current database only. Reauthenticated plaintext JSON exports include versions; older exported or backup files are not modified by later deletion. Custom templates are encrypted field definitions without stored default values; deleting a template leaves existing instances intact.

Aeglo's use of information accessed through Chrome extension APIs follows the Chrome Web Store User Data Policy, including its Limited Use requirements. Data use is limited to the user-facing local vault features described here; no data is sold, used for advertising or used for creditworthiness/lending decisions.
