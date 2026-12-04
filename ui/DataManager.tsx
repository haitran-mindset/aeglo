import { FilePicker } from "./FilePicker";
import { AppSelect } from "./AppSelect";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Download,
  Upload,
  ShieldCheck,
  FileJson,
  AlertTriangle,
} from "lucide-react";
import { MAX_FILE_BYTES } from "../core/schema";
import { parseCsv, parseImport, type ImportPreview } from "../core/portability";
import { request, download } from "./api";
import { Modal } from "./shared";
export type DataMode = "backup" | "restore" | "import" | "export";
export function DataManager({
  mode,
  unlocked,
  ids,
  onDone,
  onClose,
}: {
  mode: DataMode;
  unlocked: boolean;
  ids?: string[];
  onDone: () => Promise<void>;
  onClose: () => void;
}) {
  const [raw, setRaw] = useState(""),
    [password, setPassword] = useState(""),
    [current, setCurrent] = useState(""),
    [restoreMode, setRestoreMode] = useState<"new" | "merge" | "replace">(
      "new",
    ),
    [format, setFormat] = useState<"json" | "csv">("json"),
    [conflict, setConflict] = useState<"skip" | "keep" | "update">("skip"),
    [preview, setPreview] = useState<ImportPreview | null>(null),
    [backupPreview, setBackupPreview] = useState<{
      name: string;
      count: number;
    } | null>(null),
    [busy, setBusy] = useState(false),
    [reading, setReading] = useState(false),
    [error, setError] = useState(""),
    [confirmed, setConfirmed] = useState(false),
    [done, setDone] = useState(""),
    [headers, setHeaders] = useState<string[]>([]),
    [mapping, setMapping] = useState<Record<string, string>>({});
  const readVersion = useRef(0);
  useEffect(
    () => () => {
      readVersion.current++;
    },
    [],
  );
  async function read(file?: File) {
    const version = ++readVersion.current;
    setError("");
    setDone("");
    setPreview(null);
    setBackupPreview(null);
    setConfirmed(false);
    setHeaders([]);
    setMapping({});
    setRaw("");
    setReading(false);
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setError("File exceeds 20 MiB.");
      return;
    }
    setReading(true);
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      if (version !== readVersion.current) return;
      setRaw(text);
      if (mode === "import") {
        try {
          setPreview(parseImport(text));
        } catch (error) {
          setError((error as Error).message);
          try {
            setHeaders(parseCsv(text)[0] ?? []);
          } catch {
            setHeaders([]);
          }
        }
      }
    } catch {
      if (version === readVersion.current)
        setError(
          "Could not read this file as UTF-8. Select a valid export and retry.",
        );
    } finally {
      if (version === readVersion.current) setReading(false);
    }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (reading) return;
    setBusy(true);
    setError("");
    try {
      if (mode === "backup") {
        const data = await request<string>({ action: "backup", password });
        download(data, `aeglo-${new Date().toISOString().slice(0, 10)}.aeglo`);
        setDone(
          "Encrypted download requested. Check your Downloads folder and keep a separate safe copy.",
        );
      } else if (mode === "export") {
        if (!confirmed) throw new Error("Confirm the plaintext warning.");
        const data = await request<string>({
          action: "export",
          password,
          format,
          ids,
        });
        download(
          data,
          `aeglo-plaintext.${format}`,
          format === "csv" ? "text/csv" : "application/json",
        );
        setDone(
          "Plaintext download requested. Protect or remove the exported file after use.",
        );
      } else if (mode === "restore") {
        if (!backupPreview) {
          setBackupPreview(
            await request({ action: "preview-backup", raw, password }),
          );
        } else {
          if (!confirmed) throw new Error("Confirm the restore operation.");
          await request({
            action: "restore",
            raw,
            password,
            mode: restoreMode,
            currentPassword: current || undefined,
          });
          await onDone();
          setDone("Backup restored successfully.");
        }
      } else {
        if (!preview || !confirmed)
          throw new Error("Preview and confirm the import first.");
        const count = await request<number>({
          action: "import",
          items: preview.items,
          conflict,
        });
        await onDone();
        setDone(`${count} items imported.`);
      }
      if (mode !== "restore" || backupPreview) {
        setPassword("");
        setCurrent("");
        setRaw("");
        setPreview(null);
        setBackupPreview(null);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const title = {
    backup: "Encrypted backup",
    restore: "Restore a backup",
    import: "Import passwords",
    export: "Plaintext export",
  }[mode];
  return (
    <Modal
      title={title}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form
        onSubmit={(e) => {
          void submit(e);
        }}
        className="form-stack"
      >
        <div className="info-box">
          {mode === "backup" ? (
            <>
              <ShieldCheck />
              <p>
                Your encrypted backup includes everything needed to restore this
                vault. You will still need its master password.
              </p>
            </>
          ) : mode === "export" ? (
            <>
              <AlertTriangle />
              <p>
                Exported secrets will be readable outside Aeglo. CSV exports
                include logins only and prefix spreadsheet formula cells with an
                apostrophe; JSON preserves all fields, including saved item
                versions and their previous secrets.
              </p>
            </>
          ) : (
            <>
              <Upload />
              <p>
                {mode === "restore"
                  ? "The backup is authenticated before any local vault changes."
                  : "Import Aeglo JSON, Bitwarden JSON, or password CSV. Files are processed only on this device."}
              </p>
            </>
          )}
        </div>
        {["restore", "import"].includes(mode) && (
          <FilePicker
            label="Select file"
            disabled={busy}
            loading={reading}
            accept={mode === "restore" ? ".aeglo,.json" : ".json,.csv"}
            hint={
              mode === "restore"
                ? "Encrypted backup · .aeglo or .json · Up to 20 MiB"
                : "Password export · .json or .csv · Up to 20 MiB"
            }
            onSelect={(file) => {
              void read(file);
            }}
          />
        )}
        {reading && (
          <p role="status" className="muted">
            Reading file locally…
          </p>
        )}
        {mode === "import" && headers.length > 0 && !preview && (
          <fieldset>
            <legend>CSV field mapping</legend>
            {["title", "urls", "username", "password", "notes", "totp"].map(
              (key) => (
                <label key={key}>
                  {key}
                  <AppSelect
                    aria-label={key}
                    value={mapping[key] ?? ""}
                    onValueChange={(value) =>
                      setMapping({ ...mapping, [key]: value })
                    }
                  >
                    <option value="">Automatic</option>
                    {headers.map((h) => (
                      <option key={h}>{h}</option>
                    ))}
                  </AppSelect>
                </label>
              ),
            )}
            <button
              type="button"
              className="secondary"
              onClick={() => {
                try {
                  setPreview(parseImport(raw, mapping));
                  setError("");
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              Preview mapped items
            </button>
          </fieldset>
        )}
        {mode === "restore" && unlocked && (
          <label>
            Restore destination
            <AppSelect
              aria-label="Restore destination"
              value={restoreMode}
              onValueChange={(value) => {
                setRestoreMode(value as typeof restoreMode);
                setConfirmed(false);
              }}
            >
              <option value="new">Create a separate vault</option>
              <option value="merge">
                Merge into current vault (keep both)
              </option>
              <option value="replace">Replace current vault contents</option>
            </AppSelect>
          </label>
        )}
        {mode !== "import" && (
          <label>
            {mode === "restore"
              ? "Backup master password"
              : "Confirm master password"}
            <input
              type="password"
              autoComplete="current-password"
              required
              maxLength={1024}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setBackupPreview(null);
              }}
            />
          </label>
        )}
        {mode === "restore" && restoreMode !== "new" && (
          <label>
            Current vault master password
            <input
              type="password"
              required
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </label>
        )}
        {mode === "export" && (
          <label>
            Format
            <AppSelect
              aria-label="Format"
              value={format}
              onValueChange={(value) => setFormat(value as typeof format)}
            >
              <option value="json">Aeglo JSON — all fields</option>
              <option value="csv">Password CSV — logins only</option>
            </AppSelect>
          </label>
        )}
        {preview && (
          <>
            <div className="preview">
              <FileJson />
              <strong>
                {preview.items.length} items · {preview.format}
              </strong>
              <p>
                {preview.skipped > 0
                  ? `${preview.skipped} unsupported items excluded. `
                  : ""}
                Review these titles before importing.
              </p>
              {preview.warnings.length > 0 && (
                <details>
                  <summary>{preview.warnings.length} import notices</summary>
                  <ul>
                    {preview.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                </details>
              )}
              <ul>
                {preview.items.slice(0, 20).map((i) => (
                  <li key={i.id}>
                    {i.title} <span className="muted">{i.type}</span>
                  </li>
                ))}
              </ul>
            </div>
            <label>
              Duplicates
              <AppSelect
                aria-label="Duplicates"
                value={conflict}
                onValueChange={(value) => setConflict(value as typeof conflict)}
              >
                <option value="skip">Skip duplicates</option>
                <option value="keep">Keep both</option>
                <option value="update">Update matching items</option>
              </AppSelect>
            </label>
          </>
        )}
        {backupPreview && (
          <div className="preview">
            <strong>{backupPreview.name}</strong>
            <p>{backupPreview.count} authenticated items</p>
          </div>
        )}
        {(mode === "export" || preview || backupPreview) && (
          <label className="check">
            <input
              type="checkbox"
              required
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            {mode === "export"
              ? "I understand this file contains unencrypted secrets."
              : restoreMode === "replace" && mode === "restore"
                ? "Replace current contents. I have a backup of the existing data."
                : "I reviewed the preview and confirm this operation."}
          </label>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {done && (
          <p role="status" className="success">
            {done}
          </p>
        )}
        <div className="button-row">
          <button
            type="button"
            className="secondary"
            onClick={onClose}
            disabled={busy}
          >
            Close
          </button>
          <button
            className="primary"
            disabled={
              busy ||
              reading ||
              (mode === "import" && (!preview || preview.items.length === 0)) ||
              (mode === "restore" && !raw)
            }
          >
            {mode === "backup" || mode === "export" ? (
              <Download size={17} />
            ) : (
              <Upload size={17} />
            )}{" "}
            {busy
              ? "Processing…"
              : mode === "restore"
                ? backupPreview
                  ? "Restore vault"
                  : "Verify backup"
                : mode === "import"
                  ? "Import items"
                  : "Download"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
