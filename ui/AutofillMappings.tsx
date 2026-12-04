import { useEffect, useRef, useState } from "react";
import { Globe, Plus, Trash2, ScanLine } from "lucide-react";
import { autofillMappingSchema, type AutofillMapping } from "../core/schema";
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
export function AutofillMappings({
  urls,
  mappings,
  onChange,
}: {
  urls: string[];
  mappings: AutofillMapping[];
  onChange: (mappings: AutofillMapping[]) => void;
}) {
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
  const available = origins.filter(
    (origin) => !mappings.some((mapping) => mapping.origin === origin),
  );
  const [chosen, setChosen] = useState("");
  const selected = available.includes(chosen) ? chosen : (available[0] ?? "");
  const patch = (index: number, value: Partial<AutofillMapping>) =>
    onChange(
      mappings.map((mapping, i) =>
        i === index ? { ...mapping, ...value } : mapping,
      ),
    );
  return (
    <div className="mapping-editor">
      <p className="footnote">
        Use exact input names or IDs when automatic detection is not enough.
        Mappings apply only to the HTTPS website shown. Values are
        case-sensitive. To test, open the website and use the Aeglo toolbar
        popup.
      </p>
      {mappings.map((mapping, index) => (
        <div className="mapping-card" key={mapping.origin}>
          <div className="mapping-heading">
            <Globe size={15} />
            <strong>{mapping.origin}</strong>
            <button
              type="button"
              className="icon-button"
              aria-label={`Remove mapping for ${mapping.origin}`}
              onClick={() => onChange(mappings.filter((_, i) => i !== index))}
            >
              <Trash2 size={15} />
            </button>
          </div>
          {!origins.includes(mapping.origin) && (
            <small className="error" role="alert">
              Add this website URL above or remove its mapping.
            </small>
          )}
          {(["username", "password"] as const).map((role) => (
            <div className="mapping-input-row" key={role}>
              <label>
                <span>
                  {role === "username" ? "Username input" : "Password input"}
                </span>
                <AppSelect
                  aria-label={`Mapping ${index + 1} ${role} attribute`}
                  value={mapping[role]?.by ?? "auto"}
                  onValueChange={(value) =>
                    patch(index, {
                      [role]:
                        value === "auto"
                          ? undefined
                          : {
                              by: value as "id" | "name",
                              value: mapping[role]?.value ?? "",
                            },
                    })
                  }
                >
                  <option value="auto">Automatic</option>
                  <option value="id">ID</option>
                  <option value="name">Name</option>
                </AppSelect>
              </label>
              {mapping[role] && (
                <label>
                  <span>Exact {mapping[role]!.by}</span>
                  <input
                    aria-label={`Mapping ${index + 1} ${role} value`}
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={200}
                    value={mapping[role]!.value}
                    placeholder={role === "username" ? "identity" : "password"}
                    onChange={(event) =>
                      patch(index, {
                        [role]: {
                          ...mapping[role]!,
                          value: event.target.value,
                        },
                      })
                    }
                  />
                </label>
              )}
            </div>
          ))}
          <MappingTest mapping={mapping} />
        </div>
      ))}
      {available.length > 0 ? (
        <div className="mapping-add">
          <label>
            <span>Website</span>
            <AppSelect
              aria-label="Mapping website"
              value={selected}
              onValueChange={setChosen}
            >
              {available.map((origin) => (
                <option key={origin} value={origin}>
                  {origin}
                </option>
              ))}
            </AppSelect>
          </label>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              if (selected)
                onChange([
                  ...mappings,
                  { origin: selected, username: { by: "id", value: "" } },
                ]);
            }}
          >
            <Plus size={15} />
            Add mapping
          </button>
        </div>
      ) : (
        <small className="muted">
          {origins.length
            ? "All HTTPS websites above have a mapping."
            : "Add an HTTPS Website URL above to configure a mapping."}
        </small>
      )}
    </div>
  );
}
