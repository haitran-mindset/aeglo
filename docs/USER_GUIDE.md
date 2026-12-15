# User guide

## Create and unlock

Pin Aeglo in Chrome, choose Create your vault, set its name, and choose a unique master password of at least 14 characters. Confirm the data-loss acknowledgment. No account is created. Master passwords cannot be reset. For several vaults, the unlock selector shows an ID because names are encrypted until unlock.

The toolbar lock, configured idle timeout or browser/worker restart locks the vault. A worker may stop after the popup closes, so a new unlock can be required sooner than your configured inactivity timeout. Closing a popup alone is not a guarantee of a retained session.

## Manage secrets

Use the center plus in the popup or New item in the full vault. Choose login, secure note, card, identity, developer secret, Wi-Fi, license or custom secret. Add typed custom fields, tags and a folder as needed. Secret fields are masked by default. Search titles, usernames, URLs, folders and tags; passwords are excluded from search text.

The filter button exposes categories, favorites, recent, archive/trash and sort. Dashboard checkboxes enable bulk actions. Archived items and trashed items are excluded from autofill. Trash items can be restored within 30 days or explicitly deleted forever after master-password verification. Expired trash is cleaned while unlocked or at the next unlock. Independent vaults can be created, renamed, selected and deleted; moving selected items requires the destination password and uses an atomic transaction.

## Browser use

Open the relevant HTTPS login page and then the Aeglo popup. Saved credentials must match the exact origin, including port. Select a matching account and click Fill. Autofill never submits forms. Wrong domains, HTTP pages, cross-origin frames and ambiguous/hidden forms are refused. Username-only multi-step forms and open Shadow DOM receive bounded support.

Enable Aeglo on this site explicitly to allow the website integration. Autosave is controlled separately by Offer to save submitted logins in Settings; website access never changes that preference. The existing inline shield button opens trusted account selection rather than exposing vault contents inside the page. After submitting a login, open the popup and review the candidate before Save login or Update password. Cancel or Never for this site discards it. The candidate expires after two minutes. Submission detection does not assert the login succeeded.

Card/identity filling requires selecting the item and confirming the target website. It uses standard autocomplete tokens, so not every checkout form is supported. OTP filling uses `one-time-code`; generated password filling uses `new-password`. No automatic fill on page load exists.

## Generate and authenticate

Generator supports random passwords, PINs, and passphrases from a local wordlist. Enable desired character sets, ambiguity exclusions and optional extra characters. The random-bit estimate applies only to generated output. The local wordlist is intentionally displayed; use enough words for the strength you need.

Save a Base32 TOTP secret or `otpauth://` TOTP URI on a login, or open the **Authenticator** view (from the header QR icon or dashboard sidebar) to manage all live 2FA codes in one place. Authenticator supports:

- **Live codes and countdown**: real-time 6/8-digit codes with expiration warnings, one-click copy, and OTP autofill on matching HTTPS sites.
- **Scan tab QR**: capture and decode a visible `otpauth://` or `otpauth-migration://` QR code on the active webpage using a user-triggered `activeTab` capture (pixel buffers are cleared immediately after decoding).
- **Import QR image**: decode PNG, JPEG, or WebP QR images up to 5 MiB and 4096 pixels, including **Google Authenticator batch exports** (`otpauth-migration://offline?data=...`) with an account selection preview.
- **Add manually**: create a standalone authenticator entry (service title, optional account, and secret/URI) without requiring a password.
- **Export QR**: reveal a single `otpauth://` QR code or multi-account Google Authenticator migration QR batches from Authenticator or Item Details after verifying your master password.

TOTP supports SHA-1/256/512, six/eight digits and 15–120 second periods. Keep your device clock accurate. Storing a password and its TOTP secret together weakens factor independence.

## Backup and restore

Settings → Encrypted backup requires reauthentication and requests a `.aeglo` download. Check that your browser actually saved the file and keep a separate copy. The last-request timestamp is not proof of a completed backup. Backups need their original master password, even if the live vault password later changes.

Restore a backup from the unlock page or Settings. It is authenticated before showing the name/item count. Create a separate vault, merge keeping both item sets, or explicitly replace the current contents after confirming its password. Replace keeps the destination's key/password. Canceling or authentication failure does not overwrite the current vault.

Imports accept Aeglo JSON, supported Bitwarden JSON items, and password CSV with field mapping. Preview titles and exclusions, select duplicate behavior, and confirm. Only supported/tested fields are claimed; make an encrypted backup first. Plaintext export requires reauthentication and confirmation. JSON preserves all item fields; CSV includes logins only and prefixes formula-leading cells with an apostrophe for spreadsheet safety.

## Local security review

Security shows actionable local issues based on saved values. It does not query a breach service or certify that accounts are safe. Older passwords alone do not mandate rotation. Keep software updated and store independent backups.

## Import and large vaults

Bitwarden JSON supports login, note, card and identity records, custom fields, folders/tags and source dates. Linked fields retain their linked-field ID as text; they are not dynamically resolved. Non-web/credential-bearing URIs are retained as secret custom fields rather than autofill targets. Preview warnings disclose unsupported passkeys, attachments/history and skipped types. CSV supports vendor headers and explicit mapping; 1PUX/KDBX are not supported. Encrypted vendor exports must be decrypted with their source application first.

Vault and security lists show 100 rows per page. Search and bulk operations apply to all matching items, including other pages. Interface text is English; date formatting is a separate preference.

## Compact item editor

Start with title, username, password and website. Use Add another website for additional URLs. Expand Two-factor authentication, Custom fields, Notes or Organization when needed; existing data opens its section when editing and closing a section does not remove it. Secure notes keep their main note field visible. Import QR Code opens a local image picker. Choose an existing folder or Create folder; add tags with Enter/comma (pending text is included on save) and remove chips with their remove buttons. The star toggles favorites. Selectors support keyboard navigation and Escape; Save/Cancel stay at the bottom of the editor scroll area.

The item-row Actions menu provides Edit and Delete without opening details. Delete moves an active item to Trash; Delete forever appears in Trash and requires confirmation. Item details group masked secrets, copy controls and website links; expand Item activity for dates. Autofill displays the current site and refuses a nonmatching login; choosing a card/identity still requires the trusted confirmation. The curved footer keeps navigation and Add new item available.

Copy controls acknowledge success with a check icon for about two seconds, then return to the copy icon. Repeated copies restart the feedback; changing the value clears it. Clipboard failures remain visible. Generator supports Password/Passphrase/PIN through its mode picker; Security shows actual local findings grouped by severity. The five-part master-password meter is length guidance, not an entropy or crack-time estimate.

In the popup, choose Favorites above the item list to see active starred items; its badge shows the number saved. Toggle the star in an item detail or creation form, then use All items to return. List rows show title and item category; usernames remain available in detail and search.

On a supported HTTPS tab, the popup initially selects This website and lists active logins whose saved origin matches exactly. All items returns to the full list; no-match messaging explains the empty state. Website access and autosave are separate: Manage autosave opens the existing Settings control. Autofill temporarily disables its button while pending, shows a Filled check for two seconds after success, and shows a specific error on failure. Filled describes form input only, never a successful login. Card/Identity confirmation remains required; close its confirmation dialog after reviewing the result. No new inline dropdown or keyboard-selection workflow was added in this scope.

## Field matching for autofill

For a login page Aeglo cannot detect, open the target HTTPS website, open Aeglo from the browser toolbar, and create or edit a Login item. Add the website URL. In the label row above Username and Password, choose **Auto** (the default), **Name**, or **ID**. When using Name or ID, enter the exact attribute value below the selector. With multiple HTTPS websites, choose the target website beside each field. Remove an unused Username or Password with its × button, and use **Add username** or **Add password** to bring it back. Removed fields are not autofilled, and removing a field clears its current value and manual mappings in the saved item; earlier encrypted history is retained. For `<input name="Identity" id="identity">`, choose Username → ID → `identity` (or Name → `Identity`). Values are literal and case-sensitive, not CSS selectors.

Choose **Test mapping** to highlight configured inputs for about 2.5 seconds without filling values, then save the item. Testing requires the target website to be the active tab; use the toolbar popup rather than the full-page dashboard. Normal Autofill then applies the saved rule only on that exact HTTPS origin. An Automatic field retains detection within the matching form.

Missing or ambiguous fields, hidden/readonly inputs, invalid field types and fields in different forms are refused before filling. Password rules cannot target new-password fields. Rules are stored in the encrypted vault and retained in Aeglo JSON exports and encrypted backups; CSV does not preserve them. Direct on-page input picking is not included.

### Custom field matching

Custom fields on Login, Card, Identity and Custom items provide the same compact Auto/Name/ID selector above a full-width value input. Name and ID rules are scoped to an exact saved HTTPS website. Auto matches a unique input using its exact field name or a recognized autocomplete token; ambiguous automatic matches are skipped. An invalid explicit rule blocks the fill before any values change. Custom fields in a login must target distinct inputs in the same form; mapped PIN/password fields are excluded from standard password detection.

Login autofill includes custom fields after the user selects an account. Card, Identity and Custom item filling requires confirmation; Custom items must match a saved HTTPS website. The preview button above applies to Username/Password mappings. Custom matching rules are preserved in encrypted items, version history, JSON exports and encrypted backups. CSV omits them.

## Inline account menu and Side Panel

Enable Aeglo on the HTTPS website from the popup first. Focus a login field and click the gold Aeglo launcher, or press Alt+ArrowDown. Use Up/Down (or Home/End) to select an account, Enter to fill, and Escape to close. Aeglo fills only the current form after your selection and never submits it. Only exact-origin active logins appear, up to eight; use Open Aeglo for more accounts or to unlock. Expired/changed menus must be reopened. For OTP and new-password fields, the launcher opens the popup.

Use the **Open browser side panel** button in the popup header (or Settings → Browser integration → Open Browser Side Panel) to keep Aeglo beside the page. Website access and autofill preferences still apply. Closing a view does not bypass automatic locking.

## Security Activity and Integrity Check

Security → Check integrity authenticates the active vault's encrypted stored data and validates its structure. A failure is reported without attempting repair. Security Activity shows up to 200 local, encrypted action/time entries without secret values. A backup restores its own history; it is not a complete or tamper-proof audit log.

Permanent item deletion now asks for the master password. Plaintext export and master-password change retain their password checks.

## Developer Vault

Choose Developer secret when creating an item, then select API Key, Access Token, Database Credentials, Environment Variables, JSON Secrets, or Recovery Codes. Set Project, Environment and Expires on as needed. JSON must be valid; multiline values are preserved. Switching templates keeps previous values in additional fields. Project/environment filters and expired/within-30-days labels are available in Developer Vault.

Use View → Developer secrets in the popup filter, or Developer secrets in the full-vault sidebar. Viewing, quick-copying or editing an existing developer item requires master-password verification for that view. Quick copy uses the template's value (connection string or database password for Database Credentials). Encrypted backups and Aeglo JSON preserve developer fields; CSV exports only login items. Secrets are stored, not executed or synchronized to external providers.

## Vault Timeline

Open an item → Vault Timeline → View item history. Each entry describes the change and when it happened; old secret values are not shown in the list. Restore this version asks for your master password and restores the content from before that change. The current content becomes a saved version, and the item's ID, creation date and current archive/Trash lifecycle are preserved. Restore a trashed item first before restoring a content version.

Settings → Item history & templates controls versions per item (5/10/20; default 10) and age (30/90/180 days; default 90). Lowering limits removes older versions on the next encrypted write. Automatic maintenance also runs while unlocked and on unlock. Failed writes leave the prior stored data intact. History includes content and favorite changes, not autofill/last-used-only updates or archive/trash transitions. No versions from before installation of this feature can be recovered.

## Custom Item Templates

Settings → Manage item templates → Create template. Give it a name and add uniquely named fields of type Text, Secret, URL or Date; definitions do not save default secret values. Save the template, then create a Custom secret and select it from Item template. Enter values in the generated fields. Applying a template keeps existing fields/values; editing or removing a definition never automatically changes existing instances. Up to 50 templates, with up to 50 fields per template, are supported.

Encrypted backup/new/merge restore preserves definitions and versions; cross-vault moves copy the referenced definitions. Template ID/name collisions during merge get distinct names/IDs. Aeglo JSON item export preserves histories and saved instance fields/names, but not the vault-wide reusable definitions. CSV is logins only and does not carry versions/templates. Plaintext JSON includes old secrets when history is present.

## Trash retention

Delete moves an item to encrypted Trash and starts a 30-day deadline. Restore clears that deadline; trashing again later starts a new one. Favorites or repeated Trash actions do not extend it. Delete permanently requires master-password verification. At or after 30 days, cleanup removes the item and its saved versions while the vault is unlocked, or during the next unlock. Locked vaults are not decrypted for cleanup. Legacy Trash uses its previous update timestamp as the initial deadline anchor. Independently retained backups may still contain deleted items; database deletion is not physical erasure.

## Language and date format

Aeglo uses English throughout the interface. Settings → General → Date format offers English (local time) and ISO 8601. English mode keeps your device's timezone while using English month names and time markers, even if the browser language is Vietnamese. ISO mode also applies to item timelines, Security Activity, integrity-check timestamps and backup status. Changing the display format does not translate or modify stored item values.
