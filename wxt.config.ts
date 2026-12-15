import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "Aeglo — Password Manager & 2FA",
    description:
      "Local-first encrypted passwords and secrets. No account, cloud, or tracking.",
    minimum_chrome_version: "127",
    permissions: [
      "activeTab",
      "scripting",
      "alarms",
      "idle",
      "clipboardWrite",
      "contextMenus",
      "sidePanel",
    ],
    web_accessible_resources: [
      { resources: ["inline.html"], matches: ["https://*/*"] },
    ],
    side_panel: { default_path: "sidepanel.html" },
    optional_host_permissions: ["https://*/*"],
    content_security_policy: {
      extension_pages:
        "script-src 'self' 'wasm-unsafe-eval'; object-src 'none'; connect-src 'none'; base-uri 'none'; frame-ancestors https:",
    },
    icons: {
      16: "/icon/16.png",
      32: "/icon/32.png",
      48: "/icon/48.png",
      128: "/icon/128.png",
    },
    commands: {
      _execute_action: {
        suggested_key: { default: "Alt+Shift+A" },
        description: "Choose an account in Aeglo",
      },
      "open-vault": {
        suggested_key: { default: "Alt+Shift+V" },
        description: "Open Aeglo vault",
      },
    },
  },
  hooks: {
    "build:manifestGenerated": (_wxt, manifest) => {
      delete manifest.host_permissions;
    },
  },
  vite: () => ({ plugins: [tailwindcss()] }),
});
