import type { Item } from "../core/schema";
import {
  developerKinds,
  developerKind,
  developerValue,
} from "../core/developer";
import { AppSelect } from "./AppSelect";
export function DeveloperFields({
  item,
  onChange,
}: {
  item: Item;
  onChange: (fields: Item["fields"]) => void;
}) {
  const kind = developerKind(item);
  function update(name: string, value: string, secret = false) {
    const field: Item["fields"][number] = {
      name,
      value,
      kind: secret ? "secret" : name === "Expiration date" ? "date" : "text",
    };
    onChange(
      item.fields.some((entry) => entry.name === name)
        ? item.fields.map((entry) => (entry.name === name ? field : entry))
        : [...item.fields, field],
    );
  }
  return (
    <section
      className="developer-editor form-stack"
      aria-label="Developer secret"
    >
      <label>
        Secret type
        <AppSelect
          aria-label="Secret type"
          value={kind.value}
          onValueChange={(value) => {
            const selected = developerKinds.find(
              (entry) => entry.value === value,
            )!;
            let fields = item.fields.filter(
              (entry) => entry.name !== "Secret type",
            );
            fields = [...fields, { name: "Secret type", value, kind: "text" }];
            for (const name of selected.fields)
              if (!fields.some((entry) => entry.name === name))
                fields.push({ name, value: "", kind: "secret" });
            onChange(fields);
          }}
        >
          {developerKinds.map((entry) => (
            <option key={entry.value} value={entry.value}>
              {entry.label}
            </option>
          ))}
        </AppSelect>
      </label>
      <div className="developer-metadata">
        <label>
          Project
          <input
            maxLength={100}
            value={developerValue(item, "Project")}
            onChange={(event) => update("Project", event.target.value)}
            placeholder="Project name"
          />
        </label>
        <label>
          Environment
          <AppSelect
            aria-label="Environment"
            value={developerValue(item, "Environment")}
            onValueChange={(value) => update("Environment", value)}
          >
            <option value="">Unspecified</option>
            <option value="Development">Development</option>
            <option value="Staging">Staging</option>
            <option value="Production">Production</option>
            <option value="Testing">Testing</option>
            {developerValue(item, "Environment") &&
              !["Development", "Staging", "Production", "Testing"].includes(
                developerValue(item, "Environment"),
              ) && (
                <option value={developerValue(item, "Environment")}>
                  {developerValue(item, "Environment")}
                </option>
              )}
          </AppSelect>
        </label>
      </div>
      <label>
        Expires on
        <input
          type="date"
          value={developerValue(item, "Expiration date")}
          onChange={(event) => update("Expiration date", event.target.value)}
        />
      </label>
      {kind.fields.map((name) => (
        <label key={name}>
          {name}
          {["environment", "json", "recovery"].includes(kind.value) ? (
            <textarea
              aria-label={name}
              spellCheck={false}
              autoComplete="off"
              rows={5}
              value={developerValue(item, name)}
              onChange={(event) => update(name, event.target.value, true)}
              placeholder={
                kind.value === "json"
                  ? '{"key": "value"}'
                  : kind.value === "environment"
                    ? "KEY=value"
                    : "One recovery code per line"
              }
            />
          ) : (
            <input
              type="password"
              aria-label={name}
              autoComplete="new-password"
              value={developerValue(item, name)}
              onChange={(event) => update(name, event.target.value, true)}
            />
          )}
        </label>
      ))}
      <p className="footnote">
        Secret values stay in your encrypted vault. Switching templates keeps
        existing fields in Additional fields.
      </p>
    </section>
  );
}
