import type { Item } from "./schema";
const tokens: Record<string, string> = {
  cardholder: "cc-name",
  "card number": "cc-number",
  "expiration month (yyyy-mm)": "cc-exp",
  cvv: "cc-csc",
  "full name": "name",
  email: "email",
  phone: "tel",
  address: "street-address",
  company: "organization",
  "date of birth": "bday",
};
export function customFillFields(item: Item, origin: string) {
  return item.fields
    .filter((field) => field.value)
    .map((field) => ({
      name: field.name,
      value: field.value,
      token: tokens[field.name.toLowerCase()],
      mapping: field.autofillMappings?.find((rule) => rule.origin === origin),
    }));
}
