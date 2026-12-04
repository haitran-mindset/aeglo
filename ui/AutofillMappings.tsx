import { useEffect, useRef, useState } from "react";
import { ScanLine, X } from "lucide-react";
import {
  autofillMappingSchema,
  type AutofillMapping,
  type Item,
} from "../core/schema";
import { AppSelect } from "./AppSelect";
import { request } from "./api";

function MappingTest({ mapping }: { mapping: AutofillMapping }) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const generation = useRef(0),
    version = JSON.stringify(mapping);
  useEffect(() => {
    generation.current++;
    setMessage("");
    setError("");
    setBusy(false);
    return () => {
      generation.current++;
    };
  }, [version]);
  async function testMapping() {
    const started = ++generation.current;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const parsed = autofillMappingSchema.safeParse(mapping);
      if (!parsed.success)
        throw new Error(
          parsed.error.issues[0]?.message ?? "Check your mapping.",
        );
      const tab = await request<{ id: number; origin: string } | null>({
        action: "current-tab",
      });
      if (!tab || tab.origin !== mapping.origin)
        throw new Error(
          "Open this exact HTTPS website, then test from the Aeglo toolbar popup.",
        );
      if (started !== generation.current) return;
      const result = await request<{ count: number }>({
        action: "preview-mapping",
        tabId: tab.id,
        mapping: parsed.data,
      });
      if (started === generation.current)
        setMessage(
          `${result.count} mapped ${result.count === 1 ? "input" : "inputs"} highlighted. No values were changed.`,
        );
    } catch (error) {
      if (started === generation.current)
        setError(
          error instanceof Error ? error.message : "Could not test mapping.",
        );
    } finally {
      if (started === generation.current) setBusy(false);
    }
  }
  return (
    <div className="mapping-test">
      <button
        type="button"
        className="secondary small"
        disabled={busy}
        onClick={() => {
          void testMapping();
        }}
      >
        <ScanLine size={15} />
        {busy ? "Testing…" : "Test mapping"}
      </button>
      {message && <small role="status">{message}</small>}
      {error && (
        <small className="error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
export function AutofillFieldTarget({
  role,
  urls,
  mappings,
  onChange,
  labelPrefix,
}: {
  labelPrefix?: string;
  role: "username" | "password";
  urls: string[];
  mappings: AutofillMapping[];
  onChange: (mappings: AutofillMapping[]) => void;
}) {
  const label = labelPrefix ?? role;
  const origins = [
    ...new Set(
      urls.flatMap((value) => {
        try {
          const url = new URL(value);
          return url.protocol === "https:" && !url.username && !url.password
            ? [url.origin]
            : [];
        } catch {
          return [];
        }
      }),
    ),
  ];
  const [chosen, setChosen] = useState("");
  const origin = origins.includes(chosen) ? chosen : (origins[0] ?? "");
  const mapping = mappings.find((entry) => entry.origin === origin);
  const rule = mapping?.[role];
  function update(next: AutofillMapping["username"]) {
    if (!origin) return;
    const changed = { ...mapping, origin, [role]: next };
    const rest = mappings.filter((entry) => entry.origin !== origin);
    onChange(changed.username || changed.password ? [...rest, changed] : rest);
  }
  return (
    <div className="field-target">
      {origins.length > 1 && (
        <AppSelect
          aria-label={`${label} target website`}
          value={origin}
          onValueChange={setChosen}
        >
          {origins.map((value) => (
            <option key={value} value={value}>
              {new URL(value).host}
            </option>
          ))}
        </AppSelect>
      )}
      <div className="field-target-controls">
        <AppSelect
          aria-label={`${label} input match`}
          value={rule?.by ?? "auto"}
          disabled={!origin}
          onValueChange={(value) =>
            update(
              value === "auto"
                ? undefined
                : { by: value as "name" | "id", value: rule?.value ?? "" },
            )
          }
        >
          <option value="auto">Auto</option>
          <option value="name">Name</option>
          <option value="id">ID</option>
        </AppSelect>
        {rule && (
          <input
            aria-label={`${label} exact ${rule.by}`}
            placeholder={`Exact input ${rule.by}`}
            autoComplete="off"
            spellCheck={false}
            maxLength={200}
            value={rule.value}
            onChange={(event) => update({ ...rule, value: event.target.value })}
          />
        )}
      </div>
    </div>
  );
}
export function AutofillMappingTests({
  mappings,
  urls,
  onChange,
}: {
  mappings: AutofillMapping[];
  urls: string[];
  onChange: (mappings: AutofillMapping[]) => void;
}) {
  const origins = new Set(
    urls.flatMap((value) => {
      try {
        return [new URL(value).origin];
      } catch {
        return [];
      }
    }),
  );
  return (
    <>
      {mappings.map((mapping) => (
        <div className="field-target-test" key={mapping.origin}>
          <small className="muted">{mapping.origin}</small>
          {origins.has(mapping.origin) ? (
            <MappingTest mapping={mapping} />
          ) : (
            <>
              <small className="error" role="alert">
                This website was removed. Add its URL again or remove its field
                matching rules.
              </small>
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  onChange(
                    mappings.filter((entry) => entry.origin !== mapping.origin),
                  )
                }
              >
                <X size={15} />
                Remove matching rules
              </button>
            </>
          )}
        </div>
      ))}
    </>
  );
}

export function CustomFieldTarget({
  field,
  index,
  urls,
  onChange,
}: {
  field: Item["fields"][number];
  index: number;
  urls: string[];
  onChange: (
    rules: NonNullable<Item["fields"][number]["autofillMappings"]>,
  ) => void;
}) {
  const origins = new Set(
    urls.flatMap((value) => {
      try {
        return [new URL(value).origin];
      } catch {
        return [];
      }
    }),
  );
  const orphaned = (field.autofillMappings ?? []).filter(
    (rule) => !origins.has(rule.origin),
  );
  return (
    <>
      <AutofillFieldTarget
        role="username"
        labelPrefix={`Field ${index + 1}`}
        urls={urls}
        mappings={(field.autofillMappings ?? []).map(
          ({ origin, by, value }) => ({
            origin,
            username: { by, value },
          }),
        )}
        onChange={(mappings) =>
          onChange(
            mappings.flatMap((mapping) =>
              mapping.username
                ? [{ origin: mapping.origin, ...mapping.username }]
                : [],
            ),
          )
        }
      />
      {orphaned.length > 0 && (
        <div className="custom-target-warning">
          <small className="error">
            A matching rule belongs to a removed website.
          </small>
          <button
            type="button"
            className="text-button"
            onClick={() =>
              onChange(
                (field.autofillMappings ?? []).filter((rule) =>
                  origins.has(rule.origin),
                ),
              )
            }
          >
            Remove unused rules
          </button>
        </div>
      )}
    </>
  );
}
