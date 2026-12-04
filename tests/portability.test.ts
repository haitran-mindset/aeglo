import { describe, expect, it } from "vitest";
import { parseCsv, parseImport } from "../core/portability";
const base = {
  name: "Synthetic item",
  notes: "Private note",
  favorite: true,
  folderId: "folder",
  creationDate: "2024-02-01T00:00:00Z",
  revisionDate: "2025-01-01T00:00:00Z",
};
const bw = (items: unknown[]) =>
  JSON.stringify({
    encrypted: false,
    folders: [{ id: "folder", name: "Work" }],
    items,
  });
describe("Bitwarden export preservation", () => {
  it("imports login, note, card and identity, retaining folder, dates and custom fields", () => {
    const result = parseImport(
      bw([
        {
          ...base,
          type: 1,
          login: {
            username: "synthetic@example.invalid",
            password: "synthetic-secret",
            uris: [
              { uri: "https://example.invalid" },
              { uri: "androidapp://example.invalid" },
            ],
            totp: "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
          },
          fields: [{ name: "Token", value: "secret-token", type: 1 }],
        },
        { ...base, type: 2, secureNote: { type: 0 } },
        {
          ...base,
          type: 3,
          card: {
            cardholderName: "Synthetic User",
            number: "4111111111111111",
            expMonth: "3",
            expYear: "2030",
            code: "123",
            brand: "Visa",
          },
        },
        {
          ...base,
          type: 4,
          identity: {
            firstName: "Synthetic",
            middleName: "Q",
            lastName: "User",
            email: "identity@example.invalid",
            phone: "000000",
            address1: "123 Test Lane",
            city: "Test city",
            postalCode: "00000",
            country: "Testland",
            ssn: "synthetic-id",
            passportNumber: "synthetic-passport",
            company: "Example",
          },
        },
      ]),
    );
    expect(result.items.map((i) => i.type)).toEqual([
      "login",
      "note",
      "card",
      "identity",
    ]);
    expect(result.skipped).toBe(0);
    expect(result.items.every((i) => i.folder === "Work" && i.favorite)).toBe(
      true,
    );
    expect(result.items[0]?.createdAt).toBe(Date.parse(base.creationDate));
    expect(result.items[0]?.fields).toContainEqual({
      name: "Token",
      value: "secret-token",
      kind: "secret",
    });
    expect(
      result.items[0]?.fields.some(
        (f) => f.value === "androidapp://example.invalid",
      ),
    ).toBe(true);
    expect(result.items[2]?.fields).toContainEqual({
      name: "Card number",
      value: "4111111111111111",
      kind: "secret",
    });
    expect(result.items[2]?.fields).toContainEqual({
      name: "Expiration month (YYYY-MM)",
      value: "2030-03",
      kind: "text",
    });
    expect(result.items[3]?.fields).toContainEqual({
      name: "Full name",
      value: "Synthetic Q User",
      kind: "text",
    });
    expect(result.items[3]?.fields).toContainEqual({
      name: "Passport number",
      value: "synthetic-passport",
      kind: "secret",
    });
    expect(result.warnings.length).toBeGreaterThan(0);
  });
  it("retains the source ID for linked custom fields with a null value", () => {
    const result = parseImport(
      bw([
        {
          ...base,
          type: 1,
          login: { username: "synthetic" },
          fields: [
            { name: "Linked user", type: 3, value: null, linkedId: 100 },
          ],
        },
      ]),
    );
    expect(result.items[0]?.fields).toContainEqual({
      name: "Linked user",
      kind: "text",
      value: "Bitwarden linked field ID: 100",
    });
    expect(result.warnings.join(" ")).toMatch(/reference/);
  });
  it("reports unsupported types and passkeys without pretending they were imported", () => {
    const result = parseImport(
      bw([
        { ...base, type: 5, sshKey: { privateKey: "synthetic-only" } },
        {
          ...base,
          type: 1,
          login: { fido2Credentials: [{ credentialId: "synthetic" }] },
        },
      ]),
    );
    expect(result.skipped).toBe(1);
    expect(result.items).toHaveLength(1);
    expect(result.warnings.join(" ")).toMatch(/passkey/i);
  });
  it("rejects encrypted exports, malformed item data and invalid TOTP before confirmation", () => {
    expect(() =>
      parseImport(JSON.stringify({ encrypted: true, items: [] })),
    ).toThrow(/encrypted/i);
    expect(() =>
      parseImport(bw([{ ...base, type: 3, card: { number: 123 } }])),
    ).toThrow();
    expect(() =>
      parseImport(bw([{ ...base, type: 1, login: { totp: "invalid" } }])),
    ).toThrow(/TOTP/i);
  });
});
describe("vendor CSV contracts", () => {
  it("handles Bitwarden login/note rows, folders and multiline custom fields", () => {
    const raw =
      'folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp\r\nWork,1,login,Login,Note,"Token: token-value\nRegion: test",0,https://example.invalid,user,password,\r\nWork,0,note,Note,"line 1\nline 2",,0,,,,\r\n';
    const result = parseImport(raw);
    expect(result.format).toBe("Bitwarden CSV");
    expect(result.items.map((i) => i.type)).toEqual(["login", "note"]);
    expect(result.items[0]?.folder).toBe("Work");
    expect(result.items[0]?.favorite).toBe(true);
    expect(result.items[0]?.fields[0]).toEqual({
      name: "Token",
      value: "token-value",
      kind: "secret",
    });
    expect(result.items[1]?.notes).toBe("line 1\nline 2");
  });
  it("handles documented 1Password login/password columns and metadata", () => {
    const result = parseImport(
      'Title,Url,Username,Password,OTPAuth,Favorite,Archived,Tags,Notes\nExample,https://example.invalid,user,secret,,true,true,"work,personal",Note',
    );
    expect(result.items[0]).toMatchObject({
      title: "Example",
      favorite: true,
      status: "archived",
      tags: ["work", "personal"],
    });
  });
  it("handles Firefox export timestamps and retains unsupported source URIs safely", () => {
    const result = parseImport(
      "url,username,password,httpRealm,formActionOrigin,guid,timeCreated,timeLastUsed,timePasswordChanged\nhttps://example.invalid,user,password,,,guid,1700000000000,1710000000000,1720000000000",
    );
    expect(result.items[0]).toMatchObject({
      createdAt: 1700000000000,
      lastUsedAt: 1710000000000,
      updatedAt: 1720000000000,
    });
    const app = parseImport(
      "name,url,username,password\nApp,androidapp://example.invalid,user,secret",
    );
    expect(app.items[0]?.urls).toEqual([]);
    expect(app.items[0]?.fields[0]?.value).toBe("androidapp://example.invalid");
    expect(app.warnings).toHaveLength(1);
  });
  it.each([
    'name,password\nx,"quoted"garbage',
    "name,password\nx,ok,extra",
    "name,name,password\nx,y,z",
    "name,,password\nx,y,z",
  ])("rejects ambiguous or malformed CSV without leaking cell data", (raw) => {
    expect(() => parseImport(raw)).toThrow();
  });
  it("rejects malformed quotes directly and supports a BOM", () => {
    expect(() => parseCsv('name\n"value"garbage')).toThrow();
    expect(
      parseImport(
        "\uFEFFname,url,username,password\nExample,https://example.invalid,user,secret",
      ).items,
    ).toHaveLength(1);
  });
  it("rejects unsupported JSON instead of treating it as a Bitwarden empty vault", () => {
    expect(() => parseImport('{"items":[],"unexpected":"format"}')).toThrow();
  });
});
