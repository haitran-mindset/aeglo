import { readFile, readdir, stat } from "node:fs/promises";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const root = resolve(".output/chrome-mv3");
const manifest = JSON.parse(
  await readFile(resolve(root, "manifest.json"), "utf8"),
);
assert.equal(manifest.manifest_version, 3);
assert(
  !manifest.host_permissions?.length,
  "No mandatory host permissions allowed",
);
assert(
  !manifest.externally_connectable,
  "No external website messaging allowed",
);
assert(
  !manifest.content_scripts?.length,
  "Content scripts require explicit site opt-in",
);
assert.deepEqual(
  [...manifest.permissions].sort(),
  [
    "activeTab",
    "scripting",
    "alarms",
    "idle",
    "clipboardWrite",
    "contextMenus",
    "sidePanel",
  ].sort(),
);
assert.equal(manifest.background.service_worker, "background.js");
assert.equal(manifest.side_panel.default_path, "sidepanel.html");
assert.deepEqual(
  manifest.web_accessible_resources,
  [{ resources: ["inline.html"], matches: ["https://*/*"] }],
  "Only the restricted inline frame may be exposed to HTTPS pages",
);

assert(
  manifest.content_security_policy.extension_pages.includes(
    "connect-src 'none'",
  ),
);
assert(
  !manifest.content_security_policy.extension_pages.includes("'unsafe-eval'"),
);
for (const size of [16, 32, 48, 128])
  assert(
    (await stat(resolve(root, manifest.icons[size].replace(/^\//, "")))).size >
      0,
  );
let bytes = 0,
  files = 0;
async function inspect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) await inspect(path);
    else {
      bytes += (await stat(path)).size;
      files++;
      if (entry.name.endsWith(".js")) {
        const js = await readFile(path, "utf8");
        assert(
          !/\beval\s*\(|new Function\s*\(/.test(js),
          "Executable dynamic JS",
        );
        assert(
          !js.includes("synthetic-test-master-42!"),
          "Test secrets excluded",
        );
        assert(
          !js.includes("localhost:3000"),
          "Development endpoints excluded",
        );
      }
      assert(
        !/\.map$|\.test\.|\.spec\./.test(entry.name),
        "Test/source map artifacts excluded",
      );
    }
  }
}
await inspect(root);
console.log(
  `Manifest and production bundle checks passed: ${files} files, ${(bytes / 1024).toFixed(0)} KiB.`,
);
