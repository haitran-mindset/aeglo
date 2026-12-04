import { useState } from "react";
import { Plus, Trash2, Pencil, LayoutTemplate } from "lucide-react";
import { itemTemplateSchema, type ItemTemplate } from "../core/schema";
import { Modal } from "./shared";
import { AppSelect } from "./AppSelect";
import { request } from "./api";
export function TemplateManager({
  templates,
  refresh,
  onClose,
}: {
  templates: ItemTemplate[];
  refresh: () => Promise<void>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<ItemTemplate | null>(null),
    [deleting, setDeleting] = useState<ItemTemplate | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  function edit(value: ItemTemplate) {
    setDraft(structuredClone(value));
    setDeleting(null);
    setError("");
  }
  return (
    <Modal
      title="Custom Item Templates"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <p className="muted">
        Reusable field names and types, without saved secret values. Editing or
        deleting a template does not change existing items.
      </p>
      {draft ? (
        <form
          className="form-stack template-editor"
          onSubmit={(event) => {
            event.preventDefault();
            setError("");
            const parsed = itemTemplateSchema.safeParse({
              ...draft,
              fields: draft.fields.map((field) => ({
                ...field,
                name: field.name.trim(),
              })),
            });
            if (!parsed.success) {
              setError(
                parsed.error.issues[0]?.message ?? "Check the template fields.",
              );
              return;
            }
            setBusy(true);
            void request({ action: "save-template", template: parsed.data })
              .then(async () => {
                await refresh();
                setDraft(null);
              })
              .catch((error) => setError((error as Error).message))
              .finally(() => setBusy(false));
          }}
        >
          <label>
            Template name
            <input
              required
              maxLength={100}
              value={draft.name}
              onChange={(event) =>
                setDraft({ ...draft, name: event.target.value })
              }
            />
          </label>
          <fieldset disabled={busy}>
            <legend>Fields</legend>
            {draft.fields.map((field, index) => (
              <div className="template-field" key={index}>
                <label>
                  Field name
                  <input
                    required
                    maxLength={100}
                    aria-label={`Template field ${index + 1} name`}
                    value={field.name}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        fields: draft.fields.map((value, i) =>
                          i === index
                            ? { ...value, name: event.target.value }
                            : value,
                        ),
                      })
                    }
                  />
                </label>
                <label>
                  Type
                  <AppSelect
                    aria-label={`Template field ${index + 1} type`}
                    value={field.kind}
                    onValueChange={(value) =>
                      setDraft({
                        ...draft,
                        fields: draft.fields.map((entry, i) =>
                          i === index
                            ? { ...entry, kind: value as typeof field.kind }
                            : entry,
                        ),
                      })
                    }
                  >
                    <option value="text">Text</option>
                    <option value="secret">Secret</option>
                    <option value="url">URL</option>
                    <option value="date">Date</option>
                  </AppSelect>
                </label>
                <button
                  className="icon-button danger"
                  type="button"
                  aria-label={`Remove template field ${index + 1}`}
                  disabled={draft.fields.length === 1}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      fields: draft.fields.filter((_, i) => i !== index),
                    })
                  }
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              className="secondary"
              type="button"
              disabled={draft.fields.length >= 50}
              onClick={() =>
                setDraft({
                  ...draft,
                  fields: [...draft.fields, { name: "", kind: "text" }],
                })
              }
            >
              <Plus size={16} />
              Add template field
            </button>
          </fieldset>
          <div className="button-row">
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => {
                setDraft(null);
                setError("");
              }}
            >
              Cancel editing
            </button>
            <button className="primary" disabled={busy}>
              {busy ? "Saving…" : "Save template"}
            </button>
          </div>
        </form>
      ) : (
        <div className="template-list">
          {!templates.length && (
            <p className="empty-template">
              No templates yet. Create one for the data you use often.
            </p>
          )}
          {templates.map((template) => (
            <div className="template-row" key={template.id}>
              <LayoutTemplate size={20} />
              <span>
                <strong>{template.name}</strong>
                <small>{template.fields.length} fields</small>
              </span>
              <button
                type="button"
                className="icon-button"
                aria-label={`Edit template ${template.name}`}
                onClick={() => edit(template)}
              >
                <Pencil size={16} />
              </button>
              <button
                type="button"
                className="icon-button danger"
                aria-label={`Delete template ${template.name}`}
                onClick={() => {
                  setDeleting(template);
                  setError("");
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="primary"
            disabled={templates.length >= 50}
            onClick={() =>
              edit({
                id: crypto.randomUUID(),
                name: "",
                fields: [{ name: "", kind: "text" }],
              })
            }
          >
            <Plus size={17} />
            Create template
          </button>
        </div>
      )}
      {deleting && (
        <div className="template-delete-confirm">
          <p>
            Delete “{deleting.name}”? Items created from it will keep all their
            fields and values.
          </p>
          <div className="button-row">
            <button
              className="secondary"
              type="button"
              disabled={busy}
              onClick={() => setDeleting(null)}
            >
              Keep template
            </button>
            <button
              className="destructive"
              type="button"
              disabled={busy}
              onClick={() => {
                setBusy(true);
                void request({ action: "delete-template", id: deleting.id })
                  .then(async () => {
                    await refresh();
                    setDeleting(null);
                  })
                  .catch((error) => setError((error as Error).message))
                  .finally(() => setBusy(false));
              }}
            >
              Delete template
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </Modal>
  );
}
