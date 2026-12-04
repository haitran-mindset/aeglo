# Browser compatibility

Minimum Chromium version: 127 (`action.openPopup`). Automated E2E uses Chrome for Testing 159 on macOS arm64. The unpacked MV3 extension, Web Crypto, bundled Argon2id WASM, IndexedDB, trusted popup/vault pages, local QR decoding, explicit autofill, capture and worker restart are exercised there.

| Browser / platform                               | Status                                      |
| ------------------------------------------------ | ------------------------------------------- |
| Chrome for Testing 159.0.8154.6 / macOS arm64    | 30 synthetic E2E scenarios pass             |
| Google Chrome stable 158.0.8127.89 / macOS arm64 | 30 synthetic E2E scenarios pass             |
| Edge / Brave                                     | Not yet tested; Chromium design target only |
| Chrome / Windows / Linux                         | Not yet tested                              |
| Firefox / Safari                                 | Future targets, unsupported release         |

WXT's `wxt/browser` adapter is used. The manifest has no mandatory host access; per-site optional HTTPS permissions govern autosave/launcher. Clipboard writes require `clipboardWrite`; clipboard reading/auto-clearing is deliberately not requested. Context menus open the trusted account chooser. Idle/browser restart locks are supported; system lock semantics vary by platform.

Autofill is top-frame only and exact HTTPS-origin only. Public suffix relaxation, HTTP fill, cross-origin iframes and closed Shadow DOM are unavailable. Open Shadow DOM and multi-step username-only forms have bounded support; broad framework/real-site compatibility needs further testing. Inline account selection is delegated to the trusted popup rather than exposing titles to an untrusted page.

Passkeys are not exposed in production UI. [Chrome webAuthenticationProxy](https://developer.chrome.com/docs/extensions/reference/api/webAuthenticationProxy) is documented for remote desktop WebAuthn interception, not evidence of a complete secure standalone password-manager provider. No WebAuthn emulation or user-verification bypass is implemented. Reevaluate only with a concrete safe provider API and full registration/authentication tests.

Sources: [Chrome action API](https://developer.chrome.com/docs/extensions/reference/api/action), [worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle), [WXT manifest generation](https://wxt.dev/guide/essentials/config/manifest.html).

Actual run summaries: [BROWSER_RESULTS.json](BROWSER_RESULTS.json). React controlled-form, dynamic SPA, open Shadow DOM, browser restart and missing-permission denial fixtures pass. Native permission consent/revocation dialogs, broad real sites and other OS/browser combinations still require validation. Manual CI prepares Ubuntu/Windows/macOS with selectable Chromium/Chrome/Edge; it has not been run remotely.

Latest manual-mapping verification: all 38 scenarios pass on Chromium and Chrome stable on macOS arm64; see BROWSER_RESULTS.json. Functional fixtures isolate host OS idle transitions; native idle locking, native permission dialogs and other operating systems remain manual release checks.

Expansion verification (2026-12-04): full 44/44 on Chromium and Chrome stable; final Developer UI refinement verified with five focused expansion scenarios per channel. Sidepanel content is tested at 360×800. Native browser-chrome opening is still a manual check; this does not claim Edge/Firefox or other operating systems were tested.

Latest lifecycle build: complete 47/47 suites pass on Chromium and Chrome stable on macOS arm64. Current exact results are in BROWSER_RESULTS.json. This supersedes earlier per-feature counts, without claiming new OS/browser/native UI coverage.
