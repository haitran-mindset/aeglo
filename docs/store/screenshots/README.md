# Popup screenshots — Aeglo 1.1.0

Upload up to five of the numbered JPEG files to Chrome Web Store Screenshots. Each file is 1280×800 RGB with native 400×600 light/dark popup captures arranged side by side. No dashboard screens or real credentials are included. The original popup PNG captures are in `raw/`.

Screens: Vault, item editor, Generator, Security, Settings, Authenticator. Captured from the production popup with synthetic data in a disposable browser profile. The surrounding canvas only arranges unmodified screenshots.

Regenerate after building the extension:

```sh
./node_modules/.bin/esbuild scripts/store-popup-screenshots.ts --bundle --platform=node --format=esm --packages=external --outfile=.output/store-popup-capture.mjs
node .output/store-popup-capture.mjs
```
