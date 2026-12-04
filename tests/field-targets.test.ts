import { describe, it, expect } from "vitest";
import { itemSchema } from "../core/schema";
import { customFillFields } from "../core/field-targets";
import { versionedItem } from "../core/item-lifecycle";
const origin = "https://example.invalid";
const item = () =>
  itemSchema.parse({
    id: crypto.randomUUID(),
    type: "login",
    title: "Synthetic custom target",
    urls: [origin],
    fields: [
      {
        name: "Tenant",
        value: "synthetic-value",
        kind: "secret",
        autofillMappings: [{ origin, by: "id", value: "tenant" }],
      },
    ],
    createdAt: 1,
    updatedAt: 1,
  });
describe("custom field targets", () => {
  it("retains exact origin rules and sends only the current website rule", () => {
    const saved = item();
    expect(customFillFields(saved, origin)[0]?.mapping).toEqual({
      origin,
      by: "id",
      value: "tenant",
    });
    expect(
      customFillFields(saved, "https://other.invalid")[0]?.mapping,
    ).toBeUndefined();
    expect(
      customFillFields(
        { ...saved, fields: [{ name: "Empty", kind: "text", value: "" }] },
        origin,
      ),
    ).toEqual([]);
  });
  it("rejects non-HTTPS, unsaved, duplicate or empty custom target rules", () => {
    const saved = item();
    for (const rules of [
      [{ origin: "http://example.invalid", by: "id", value: "tenant" }],
      [{ origin: "https://other.invalid", by: "id", value: "tenant" }],
      [{ origin, by: "id", value: "" }],
      [
        ...saved.fields[0]!.autofillMappings!,
        ...saved.fields[0]!.autofillMappings!,
      ],
    ])
      expect(
        itemSchema.safeParse({
          ...saved,
          fields: [{ ...saved.fields[0], autofillMappings: rules }],
        }).success,
      ).toBe(false);
  });
  it("versions custom matching rules with the encrypted item snapshot", () => {
    const saved = item();
    const changed = versionedItem(
      saved,
      {
        ...saved,
        fields: saved.fields.map((field) => ({
          ...field,
          autofillMappings: [],
        })),
      },
      2,
    );
    expect(changed.history?.[0]?.changes).toContain("fields");
    expect(changed.history?.[0]?.snapshot.fields[0]?.autofillMappings).toEqual(
      saved.fields[0]?.autofillMappings,
    );
  });
});
