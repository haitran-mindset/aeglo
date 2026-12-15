# Permission justification

| Permission | Existing feature | Scope |
|---|---|---|
| activeTab | User-triggered autofill and active-tab QR scanning (`captureVisibleTab`) | Browser grants temporary access after a user gesture |
| sidePanel | Open Aeglo in the browser side panel from popup header or Settings | Top-level extension view only |
| scripting | Isolated top-frame fill and per-site runtime script registration | Explicit fill, or separately granted HTTPS site |
| alarms | Idle/expiry and pending-capture cleanup checks across MV3 lifecycle | No keepalive hack |
| idle | Configurable lock on system idle/locked state | Does not inspect user content |
| clipboardWrite | Explicit copy password/field/OTP | No clipboardRead permission |
| contextMenus | Open trusted account chooser from editable field | No direct secret injection from menu |
| optional https://*/* | Enable autosave and inline launcher for a selected HTTPS website | Requested per origin only; revocable in Settings/browser |

No mandatory host permissions, cookies, history, webRequest, nativeMessaging, storage.sync, downloads, notifications, clipboardRead or remote communication permissions. IndexedDB does not require chrome.storage access. Opening an extension tab does not require broad `tabs` permission.

WXT auto-derived host permissions are removed by the manifest generation hook and checked by `pnpm check:bundle`. The test harness copies the built extension into a temporary directory and pregrants only two synthetic test hosts; these grants are never written into the production manifest.
