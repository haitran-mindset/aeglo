import { DeveloperFields } from "./DeveloperFields";
import { developerKind, managedDeveloperFields } from "../core/developer";
import { FilePicker } from "./FilePicker";
import {
  AutofillFieldTarget,
  AutofillMappingTests,
  CustomFieldTarget,
} from "./AutofillMappings";
import { AppSelect } from "./AppSelect";
import {
  useState,
  useId,
  Children,
  cloneElement,
  isValidElement,
  useRef,
  useEffect,
  type ReactNode,
  type FormEvent,
} from "react";
import {
  Plus,
  Trash2,
  RefreshCw,
  Eye,
  EyeOff,
  Star,
  ChevronDown,
  X,
} from "lucide-react";
import {
  itemSchema,
  type Item,
  type ItemType,
  type ItemTemplate,
} from "../core/schema";
import { generate, defaultGenerator } from "../core/generator";
import { readTotpQr } from "./read-qr";
import { categories, Modal } from "./shared";
const itemTypeIcons = Object.fromEntries(
  categories.map(({ type, icon: Icon }) => [
    type,
    <Icon key={type} size={16} aria-hidden="true" />,
  ]),
);
const presets: Record<
  ItemType,
  [string, "text" | "secret" | "url" | "date"][]
> = {
  login: [],
  note: [],
  card: [
    ["Cardholder", "text"],
    ["Card number", "secret"],
    ["Expiration month (YYYY-MM)", "text"],
    ["CVV", "secret"],
    ["Issuer", "text"],
    ["Billing address", "text"],
  ],
  identity: [
    ["Full name", "text"],
    ["Email", "text"],
    ["Phone", "text"],
    ["Address", "text"],
    ["Date of birth", "date"],
    ["Company", "text"],
    ["Job title", "text"],
    ["Identity number", "secret"],
  ],
  developer: [
    ["Secret type", "text"],
    ["Project", "text"],
    ["API key", "secret"],
    ["Client ID", "text"],
    ["Client secret", "secret"],
    ["Environment", "text"],
    ["Endpoint", "url"],
    ["Expiration date", "date"],
  ],
  wifi: [
    ["Network name", "text"],
    ["Security type", "text"],
  ],
  license: [
    ["License key", "secret"],
    ["Owner", "text"],
    ["Version", "text"],
    ["Purchase date", "date"],
    ["Expiration date", "date"],
  ],
  custom: [],
  authenticator: [],
};
export function emptyItem(type: ItemType = "login", password = ""): Item {
  return {
    id: crypto.randomUUID(),
    type,
    title: "",
    username: "",
    password,
    urls: [],
    notes: "",
    fields: presets[type].map(([name, kind]) => ({ name, kind, value: "" })),
    tags: [],
    folder: "",
    favorite: false,
    status: "active",
    totp: "",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    lastUsedAt: 0,
  };
}
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./components/collapsible";
import { Field, FieldGroup, FieldLabel } from "./components/field";
import { Badge } from "./components/badge";

function OptionalSection({
  title,
  children,
  initialOpen = false,
  summary,
}: {
  title: string;
  children: ReactNode;
  initialOpen?: boolean;
  summary?: string;
}) {
  return (
    <Collapsible defaultOpen={initialOpen} className="editor-section">
      <CollapsibleTrigger type="button" className="editor-section-trigger">
        <span>{title}</span>
        <span className="section-summary">
          {summary}
          <ChevronDown size={16} />
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <FieldGroup className="editor-section-body">{children}</FieldGroup>
      </CollapsibleContent>
    </Collapsible>
  );
}
function EditorField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const id = useId();
  const controls = Children.map(children, (child) => {
    if (!isValidElement<{ id?: string; children?: ReactNode }>(child))
      return child;
    if (child.type === "div")
      return cloneElement(
        child,
        {},
        Children.map(child.props.children, (node) =>
          isValidElement<{ id?: string }>(node) && node.type === "input"
            ? cloneElement(node, { id })
            : node,
        ),
      );
    return cloneElement(child, { id });
  });
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {controls}
    </Field>
  );
}
export function ItemEditor({
  item,
  folders = [],
  templates = [],
  onSave,
  onClose,
}: {
  item: Item;
  folders?: string[];
  templates?: ItemTemplate[];
  onSave: (item: Item) => Promise<void>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(item),
    [urls, setUrls] = useState(item.urls.length ? item.urls : [""]),
    [tagInput, setTagInput] = useState(""),
    [newFolder, setNewFolder] = useState(false),
    [createdFolders, setCreatedFolders] = useState<string[]>([]),
    [reveal, setReveal] = useState(false),
    [busy, setBusy] = useState(false),
    [qrBusy, setQrBusy] = useState(false),
    [error, setError] = useState("");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const patch = (value: Partial<Item>) => setDraft((d) => ({ ...d, ...value }));
  const removed = (role: "username" | "password") =>
    draft.disabledLoginFields?.includes(role);
  const removeLoginField = (role: "username" | "password") => {
    const mappings = (draft.autofillMappings ?? []).flatMap((mapping) => {
      const next = { ...mapping, [role]: undefined };
      return next.username || next.password ? [next] : [];
    });
    patch({
      [role]: "",
      disabledLoginFields: [
        ...new Set([...(draft.disabledLoginFields ?? []), role]),
      ],
      autofillMappings: mappings,
    });
  };
  const target = (role: "username" | "password") => (
    <div className="login-field-options">
      <AutofillFieldTarget
        role={role}
        urls={urls}
        mappings={draft.autofillMappings ?? []}
        onChange={(autofillMappings) => patch({ autofillMappings })}
      />
      <button
        type="button"
        className="icon-button"
        aria-label={`Remove ${role} field`}
        onClick={() => removeLoginField(role)}
      >
        <X size={16} />
      </button>
    </div>
  );
  const collectTags = () => [
    ...new Set([
      ...draft.tags,
      ...tagInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    ]),
  ];
  const addTags = () => {
    patch({ tags: collectTags() });
    setTagInput("");
  };
  const folderOptions = [
    ...new Set([...folders, ...createdFolders, draft.folder].filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || qrBusy) return;
    setBusy(true);
    setError("");
    try {
      const parsed = itemSchema.safeParse({
        ...draft,
        urls: urls.map((u) => u.trim()).filter(Boolean),
        tags: collectTags(),
        folder: draft.folder.trim(),
      });
      if (!parsed.success) {
        setError(
          parsed.error.issues
            .slice(0, 3)
            .map((issue) => issue.message)
            .join(" "),
        );
        return;
      }
      await onSave(parsed.data);
      onClose();
    } catch {
      if (alive.current)
        setError(
          "Could not save. Check fields, URLs, TOTP secret, and session; then retry.",
        );
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  return (
    <Modal
      title={item.title ? "Edit item" : "New item"}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form
        onSubmit={(e) => {
          void submit(e);
        }}
        className="form-stack item-editor"
      >
        <fieldset disabled={busy || qrBusy} className="editor-controls">
          <FieldGroup className="editor-primary">
            <div className="editor-type-row">
              <EditorField label="Item type">
                <AppSelect
                  aria-label="Item type"
                  optionIcons={itemTypeIcons}
                  value={draft.type}
                  onValueChange={(value) => {
                    const type = value as ItemType;
                    patch({
                      type,
                      templateId:
                        type === "custom" ? draft.templateId : undefined,
                      templateName:
                        type === "custom" ? draft.templateName : undefined,
                      disabledLoginFields:
                        type === "login"
                          ? draft.disabledLoginFields
                          : undefined,
                      autofillMappings:
                        type === "login" ? draft.autofillMappings : undefined,
                      fields: presets[type].map(([name, kind]) => ({
                        name,
                        kind,
                        value: "",
                      })),
                    });
                  }}
                >
                  {categories.map((c) => (
                    <option key={c.type} value={c.type}>
                      {c.singular}
                    </option>
                  ))}
                </AppSelect>
              </EditorField>
              <button
                type="button"
                className="favorite-toggle"
                aria-label="Add to favorites"
                aria-pressed={draft.favorite}
                title={
                  draft.favorite ? "Remove from favorites" : "Add to favorites"
                }
                onClick={() => patch({ favorite: !draft.favorite })}
              >
                <Star
                  size={20}
                  fill={draft.favorite ? "currentColor" : "none"}
                />
              </button>
            </div>
            {draft.type === "custom" && (
              <EditorField label="Item template">
                <AppSelect
                  aria-label="Item template"
                  value={draft.templateId ?? ""}
                  onValueChange={(id) => {
                    const template = templates.find((entry) => entry.id === id);
                    if (!template) {
                      patch({ templateId: undefined, templateName: undefined });
                      return;
                    }
                    const fields = [...draft.fields];
                    for (const field of template.fields)
                      if (
                        !fields.some(
                          (entry) =>
                            entry.name === field.name &&
                            entry.kind === field.kind,
                        )
                      )
                        fields.push({ ...field, value: "" });
                    patch({
                      templateId: template.id,
                      templateName: template.name,
                      fields,
                    });
                  }}
                >
                  <option value="">Blank custom item</option>
                  {templates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                  {draft.templateId &&
                    !templates.some(
                      (template) => template.id === draft.templateId,
                    ) && (
                      <option value={draft.templateId}>
                        {draft.templateName ?? "Removed template"}
                      </option>
                    )}
                </AppSelect>
                <small className="muted">
                  Manage templates in Settings. Applying a template keeps
                  existing fields and values.
                </small>
              </EditorField>
            )}
            <EditorField label="Title">
              <input
                autoFocus
                required
                maxLength={500}
                value={draft.title}
                onChange={(e) => patch({ title: e.target.value })}
                placeholder="Give this item a name"
              />
            </EditorField>
            {draft.type === "login" && !removed("username") && (
              <div className="login-field">
                <EditorField label="Username or email">
                  <input
                    value={draft.username}
                    onChange={(e) => patch({ username: e.target.value })}
                    autoComplete="off"
                  />
                </EditorField>
                {target("username")}
              </div>
            )}
            {["login", "wifi"].includes(draft.type) &&
              (draft.type !== "login" || !removed("password")) && (
                <div className="login-field">
                  <EditorField label="Password">
                    <div className="input-actions">
                      <input
                        aria-label="Password"
                        type={reveal ? "text" : "password"}
                        value={draft.password}
                        onChange={(e) => patch({ password: e.target.value })}
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        className="icon-button"
                        aria-label="Toggle password visibility"
                        onClick={() => setReveal(!reveal)}
                      >
                        {reveal ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label="Generate password"
                        onClick={() =>
                          patch({ password: generate(defaultGenerator).value })
                        }
                      >
                        <RefreshCw size={17} />
                      </button>
                    </div>
                  </EditorField>
                  {draft.type === "login" && target("password")}
                </div>
              )}
            {draft.type === "login" && (
              <div className="login-add-fields">
                {(["username", "password"] as const)
                  .filter(removed)
                  .map((role) => (
                    <button
                      key={role}
                      type="button"
                      className="text-button"
                      onClick={() =>
                        patch({
                          disabledLoginFields:
                            draft.disabledLoginFields?.filter(
                              (value) => value !== role,
                            ),
                        })
                      }
                    >
                      <Plus size={15} />
                      Add {role}
                    </button>
                  ))}
              </div>
            )}
            {draft.type === "developer" && (
              <DeveloperFields
                item={draft}
                onChange={(fields) => patch({ fields })}
              />
            )}
            {[
              "login",
              "license",
              "developer",
              "custom",
              "card",
              "identity",
            ].includes(draft.type) && (
              <Field>
                <span className="editor-field-title">Websites</span>
                {!urls.some((value) => {
                  try {
                    const url = new URL(value);
                    return (
                      url.protocol === "https:" &&
                      !url.username &&
                      !url.password
                    );
                  } catch {
                    return false;
                  }
                }) && (
                  <small className="muted">
                    Add an HTTPS website to use Name or ID matching.
                  </small>
                )}
                <div className="website-list">
                  {urls.map((url, index) => (
                    <div className="website-row" key={index}>
                      <input
                        aria-label={
                          index === 0
                            ? "Website URL"
                            : `Website URL ${index + 1}`
                        }
                        value={url}
                        maxLength={2000}
                        placeholder="https://example.com"
                        autoComplete="off"
                        onChange={(e) =>
                          setUrls((current) =>
                            current.map((u, i) =>
                              i === index ? e.target.value : u,
                            ),
                          )
                        }
                      />
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Remove website ${index + 1}`}
                        disabled={urls.length === 1 && !url}
                        onClick={() =>
                          setUrls((current) =>
                            current.length === 1
                              ? [""]
                              : current.filter((_, i) => i !== index),
                          )
                        }
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="text-button"
                    disabled={urls.length >= 30}
                    onClick={() => setUrls((current) => [...current, ""])}
                  >
                    <Plus size={15} />
                    Add another website
                  </button>
                </div>
              </Field>
            )}
          </FieldGroup>
          {draft.type === "login" && (
            <AutofillMappingTests
              mappings={draft.autofillMappings ?? []}
              urls={urls}
              onChange={(autofillMappings) => patch({ autofillMappings })}
            />
          )}
          {draft.type === "login" && (
            <OptionalSection
              title="Two-factor authentication"
              initialOpen={!!item.totp}
              summary={draft.totp ? "Configured" : "Optional"}
            >
              <EditorField label="Authenticator secret or otpauth URI">
                <input
                  aria-label="Authenticator secret or otpauth URI"
                  value={draft.totp}
                  onChange={(e) => patch({ totp: e.target.value })}
                  type="password"
                  autoComplete="off"
                />
              </EditorField>
              <small className="muted">
                Storing both factors together reduces their independence.
              </small>
              <FilePicker
                qr
                label="Import TOTP QR image"
                loading={qrBusy}
                accept="image/png,image/jpeg,image/webp"
                hint="PNG, JPEG or WebP · Processed on your device"
                onSelect={(file) => {
                  setError("");
                  setQrBusy(true);
                  void readTotpQr(file)
                    .then((totp) => {
                      if (alive.current) patch({ totp });
                    })
                    .catch((error) => {
                      if (alive.current) setError((error as Error).message);
                    })
                    .finally(() => {
                      if (alive.current) setQrBusy(false);
                    });
                }}
              />
            </OptionalSection>
          )}
          <OptionalSection
            key={draft.type + "-fields-" + (draft.templateId ?? "")}
            title="Custom fields"
            initialOpen={draft.fields.length > 0}
            summary={
              draft.fields.length ? `${draft.fields.length} fields` : "Optional"
            }
          >
            {draft.fields.map((field, index) =>
              draft.type === "developer" &&
              managedDeveloperFields.has(field.name) &&
              (
                [
                  "Secret type",
                  "Project",
                  "Environment",
                  "Expiration date",
                  ...developerKind(draft).fields,
                ] as string[]
              ).includes(field.name) ? null : (
                <div className="custom-field" key={index}>
                  <div className="custom-field-header">
                    <label className="custom-field-name">
                      <span>Field name</span>
                      <input
                        aria-label={`Field ${index + 1} name`}
                        required
                        maxLength={100}
                        value={field.name}
                        placeholder="e.g. Account number"
                        onChange={(e) =>
                          patch({
                            fields: draft.fields.map((f, i) =>
                              i === index ? { ...f, name: e.target.value } : f,
                            ),
                          })
                        }
                      />
                    </label>
                    <div className="custom-field-kind">
                      <span>Type</span>
                      <AppSelect
                        aria-label={`Field ${index + 1} type`}
                        value={field.kind}
                        onValueChange={(value) =>
                          patch({
                            fields: draft.fields.map((f, i) =>
                              i === index
                                ? { ...f, kind: value as typeof f.kind }
                                : f,
                            ),
                          })
                        }
                      >
                        <option value="text">Text</option>
                        <option value="secret">Secret</option>
                        <option value="url">URL</option>
                        <option value="date">Date</option>
                      </AppSelect>
                    </div>
                    <button
                      type="button"
                      className="icon-button custom-field-remove"
                      aria-label={"Remove " + field.name}
                      onClick={() =>
                        patch({
                          fields: draft.fields.filter((_, i) => i !== index),
                        })
                      }
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <div className="custom-field-value-block">
                    <label className="custom-field-value">
                      <span>Value</span>
                      <input
                        aria-label={field.name + " value"}
                        type={
                          field.kind === "secret"
                            ? "password"
                            : field.kind === "date"
                              ? "date"
                              : "text"
                        }
                        placeholder={
                          field.kind === "secret"
                            ? "Enter a secret value"
                            : field.kind === "url"
                              ? "https://example.com"
                              : "Enter a value"
                        }
                        value={field.value}
                        onChange={(e) =>
                          patch({
                            fields: draft.fields.map((f, i) =>
                              i === index ? { ...f, value: e.target.value } : f,
                            ),
                          })
                        }
                      />
                    </label>
                    {["login", "card", "identity", "custom"].includes(
                      draft.type,
                    ) && (
                      <CustomFieldTarget
                        field={field}
                        index={index}
                        urls={urls}
                        onChange={(autofillMappings) =>
                          patch({
                            fields: draft.fields.map((entry, i) =>
                              i === index
                                ? { ...entry, autofillMappings }
                                : entry,
                            ),
                          })
                        }
                      />
                    )}
                  </div>
                </div>
              ),
            )}

            <button
              type="button"
              className="text-button"
              disabled={draft.fields.length >= 100}
              onClick={() =>
                patch({
                  fields: [
                    ...draft.fields,
                    { name: "Custom field", kind: "secret", value: "" },
                  ],
                })
              }
            >
              <Plus size={16} />
              Add field
            </button>
          </OptionalSection>
          {draft.type === "note" ? (
            <EditorField label="Secure note">
              <textarea
                rows={5}
                value={draft.notes}
                onChange={(e) => patch({ notes: e.target.value })}
              />
            </EditorField>
          ) : (
            <OptionalSection
              title="Notes"
              initialOpen={!!item.notes}
              summary={draft.notes ? "Added" : "Optional"}
            >
              <EditorField label="Notes">
                <textarea
                  rows={4}
                  value={draft.notes}
                  onChange={(e) => patch({ notes: e.target.value })}
                />
              </EditorField>
            </OptionalSection>
          )}
          <OptionalSection
            title="Organization"
            initialOpen={!!item.folder || !!item.tags.length}
            summary={
              draft.folder ||
              (draft.tags.length
                ? `${draft.tags.length} tags`
                : "Folder & tags")
            }
          >
            <EditorField label="Folder">
              <AppSelect
                aria-label="Folder"
                value={draft.folder}
                onValueChange={(value) => patch({ folder: value })}
              >
                <option value="">No folder</option>
                {folderOptions.map((folder) => (
                  <option key={folder} value={folder}>
                    {folder}
                  </option>
                ))}
              </AppSelect>
            </EditorField>
            {newFolder ? (
              <div className="website-row">
                <input
                  aria-label="New folder name"
                  maxLength={100}
                  placeholder="New folder name"
                  value={draft.folder}
                  onChange={(e) => patch({ folder: e.target.value })}
                />
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    const name = draft.folder.trim();
                    if (name)
                      setCreatedFolders((current) => [
                        ...new Set([...current, name]),
                      ]);
                    patch({ folder: name });
                    setNewFolder(false);
                  }}
                >
                  Done
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="text-button"
                onClick={() => setNewFolder(true)}
              >
                <Plus size={15} />
                Create folder
              </button>
            )}
            <Field>
              <label className="editor-label">
                <span>Tags</span>
                <input
                  aria-label="Tags"
                  maxLength={100}
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onBlur={addTags}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTags();
                    } else if (e.key === "Backspace" && !tagInput)
                      patch({ tags: draft.tags.slice(0, -1) });
                  }}
                  placeholder="Add a tag, then press Enter"
                />
              </label>
              <div className="tag-chips">
                {draft.tags.map((tag) => (
                  <Badge variant="secondary" key={tag}>
                    {tag}
                    <button
                      type="button"
                      className="tag-remove"
                      aria-label={`Remove tag ${tag}`}
                      onClick={() =>
                        patch({ tags: draft.tags.filter((t) => t !== tag) })
                      }
                    >
                      <X size={12} />
                    </button>
                  </Badge>
                ))}
              </div>
            </Field>
          </OptionalSection>
        </fieldset>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="button-row editor-footer">
          <button
            type="button"
            className="secondary"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          <button className="primary" disabled={busy || qrBusy}>
            {busy ? "Encrypting…" : "Save item"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
