import { test, expect, type Page } from "@playwright/test";
import { build } from "esbuild";
import { launchExtension, createVault, rpc, snapshot } from "./helpers";
import { itemSchema } from "../../core/schema";
let app: Awaited<ReturnType<typeof launchExtension>>, site: Page, id: string;
const secret = "synthetic-form-secret-42!",
  username = "synthetic@aeglo.test";
const form =
  '<form><label>Email<input name="email" autocomplete="username" type="email"></label><label>Password<input name="password" autocomplete="current-password" type="password"></label><button>Sign in</button></form>';
test.beforeAll(async () => {
  app = await launchExtension();
  await createVault(app.page);
  id = crypto.randomUUID();
  expect(
    (
      await rpc(app.page, {
        action: "save",
        item: itemSchema.parse({
          id,
          type: "login",
          title: "Form fixtures",
          username,
          password: secret,
          urls: ["https://login.aeglo.test"],
          createdAt: 1,
          updatedAt: 1,
        }),
      })
    ).ok,
  ).toBe(true);
  const react = await build({
    stdin: {
      contents: `import React,{useState} from 'react';import{createRoot}from'react-dom/client';function Form(){const[u,setU]=useState(''),[p,setP]=useState('');return <form onSubmit={e=>{e.preventDefault();document.body.dataset.submitted='true'}}><label>Email<input autoComplete="username" type="email" value={u} onChange={e=>setU(e.target.value)}/></label><label>Password<input autoComplete="current-password" type="password" value={p} onChange={e=>setP(e.target.value)}/></label><output role="status">{u+'|'+p}</output><button>Sign in</button></form>}createRoot(document.getElementById('root')).render(<Form/>);`,
      loader: "tsx",
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  await app.context.route(
    /^https:\/\/(login|evil)\.aeglo\.test\//,
    async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/react.js") {
        await route.fulfill({
          contentType: "text/javascript",
          body: react.outputFiles[0]!.text,
        });
        return;
      }
      let body = form;
      if (path === "/react")
        body = '<div id="root"></div><script src="/react.js"></script>';
      if (path === "/shadow")
        body =
          '<div id="host"></div><script>const root=document.querySelector("#host").attachShadow({mode:"open"});const form=document.createElement("form");for(const [label,type,autocomplete] of [["Email","email","username"],["Password","password","current-password"]]){const wrapper=document.createElement("label"),input=document.createElement("input");wrapper.append(label);input.type=type;input.autocomplete=autocomplete;wrapper.append(input);form.append(wrapper);}root.append(form);</script>';
      if (path === "/username")
        body =
          '<form><label>Email<input type="email" autocomplete="username"></label><button>Next</button></form>';
      if (path === "/dynamic")
        body =
          '<button id="show">Show login</button><div id="root"></div><template id="form">' +
          form +
          '</template><script>document.querySelector("#show").onclick=()=>document.querySelector("#root").append(document.querySelector("#form").content.cloneNode(true));</script>';
      if (path === "/transparent")
        body = '<div style="opacity:0">' + form + "</div>";
      if (path === "/offscreen")
        body =
          '<div style="position:absolute;left:-10000px">' + form + "</div>";
      if (path === "/ambiguous") body = form + form;
      if (path === "/iframe")
        body =
          '<iframe title="Cross-origin login" src="https://evil.aeglo.test/login"></iframe>';
      await route.fulfill({
        contentType: "text/html",
        body: "<!doctype html><title>Synthetic form fixture</title>" + body,
      });
    },
  );
});
test.beforeEach(async () => {
  site = await app.context.newPage();
});
test.afterEach(async () => {
  await site?.close();
  await app.page.bringToFront();
});
test.afterAll(async () => {
  await app?.close();
});
async function fill() {
  await site.bringToFront();
  const response = await rpc<{ id: number; origin: string }>(app.page, {
    action: "current-tab",
  });
  if (!response.ok) throw new Error(response.error);
  return rpc(app.page, {
    action: "fill",
    id,
    tabId: response.value.id,
    origin: response.value.origin,
  });
}
test("updates a real React controlled form without submitting it", async () => {
  await site.goto("https://login.aeglo.test/react");
  await expect(site.getByLabel("Password", { exact: true })).toBeVisible();
  expect((await fill()).ok).toBe(true);
  await expect(site.getByRole("status")).toHaveText(username + "|" + secret);
  expect(await site.getAttribute("body", "data-submitted")).toBeNull();
});
test("fills an open shadow-root form and a username-only step", async () => {
  await site.goto("https://login.aeglo.test/shadow");
  expect((await fill()).ok).toBe(true);
  await expect(site.getByLabel("Password", { exact: true })).toHaveValue(
    secret,
  );
  await site.goto("https://login.aeglo.test/username");
  expect((await fill()).ok).toBe(true);
  await expect(site.getByLabel("Email", { exact: true })).toHaveValue(username);
});
test("fills a dynamically created SPA form", async () => {
  await site.goto("https://login.aeglo.test/dynamic");
  await site.getByRole("button", { name: "Show login", exact: true }).click();
  expect((await fill()).ok).toBe(true);
  await expect(site.getByLabel("Password", { exact: true })).toHaveValue(
    secret,
  );
});
test("refuses transparent, offscreen and ambiguous form targets", async () => {
  for (const path of ["transparent", "offscreen", "ambiguous"]) {
    await site.goto("https://login.aeglo.test/" + path);
    expect((await fill()).ok).toBe(false);
    for (const input of await site.locator("input[type=password]").all())
      await expect(input).toHaveValue("");
  }
});
test("never enters credentials into a cross-origin iframe", async () => {
  await site.goto("https://login.aeglo.test/iframe");
  expect((await fill()).ok).toBe(false);
  await expect(
    site.frameLocator("iframe").getByLabel("Password", { exact: true }),
  ).toHaveValue("");
});
test("ignored sites cannot create a new pending capture", async () => {
  await site.goto("https://login.aeglo.test/login");
  await site.bringToFront();
  expect(
    (
      await rpc(app.page, {
        action: "enable-site",
        origin: "https://login.aeglo.test",
      })
    ).ok,
  ).toBe(true);
  const state = await snapshot(app.page);
  expect(
    (
      await rpc(app.page, {
        action: "preferences",
        preferences: {
          ...state.data!.preferences,
          ignoredOrigins: ["https://login.aeglo.test"],
        },
      })
    ).ok,
  ).toBe(true);
  await site.evaluate(() =>
    document
      .querySelector("form")!
      .addEventListener("submit", (e) => e.preventDefault()),
  );
  await site.getByLabel("Email", { exact: true }).fill("ignored@aeglo.test");
  await site.getByLabel("Password", { exact: true }).fill("synthetic-ignored");
  await site.getByRole("button", { name: "Sign in", exact: true }).click();
  const ignored = await rpc(app.page, { action: "pending" });
  expect(ignored).toEqual({ ok: true, value: null });
});
