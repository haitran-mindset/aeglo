import { formatDateTime, type DateDisplayFormat } from "./format-date";
import { useState } from "react";
import {
  History,
  KeyRound,
  ShieldCheck,
  Globe,
  PlusCircle,
  RotateCcw,
  LockKeyhole,
} from "lucide-react";
import type { Item, ItemVersion } from "../core/schema";
import { Modal } from "./shared";
import { request } from "./api";
const labels: Record<ItemVersion["changes"][number], string> = {
  password: "Password updated",
  totp: "Two-factor authentication updated",
  websites: "Website settings updated",
  fields: "Fields updated",
  organization: "Organization updated",
  title: "Title or username updated",
  notes: "Notes updated",
  type: "Item type updated",
  favorite: "Favorite updated",
  template: "Template updated",
};
export function ItemTimeline({
  item,
  onRestored,
  dateFormat = "locale",
}: {
  item: Item;
  dateFormat?: DateDisplayFormat;
  onRestored: () => Promise<void>;
}) {
  const [selected, setSelected] = useState<ItemVersion | null>(null),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const versions = [...(item.history ?? [])].reverse();
  return (
    <section className="item-timeline" aria-label="Item history">
      <div className="timeline-heading">
        <div>
          <h2>Vault Timeline</h2>
          <p>Item history · {versions.length} saved versions</p>
        </div>
        <History size={22} />
      </div>
      <details>
        <summary>View item history</summary>
        <ol>
          {versions.map((version) => {
            const Icon = version.changes.includes("password")
              ? KeyRound
              : version.changes.includes("totp")
                ? ShieldCheck
                : version.changes.includes("websites")
                  ? Globe
                  : History;
            return (
              <li key={version.id}>
                <span className="timeline-marker">
                  <Icon size={18} />
                </span>
                <div>
                  <strong>
                    {version.changes
                      .map((change) => labels[change])
                      .join(" · ")}
                  </strong>
                  <time dateTime={new Date(version.at).toISOString()}>
                    {formatDateTime(version.at, dateFormat)}
                  </time>
                  <small>
                    Previous version:{" "}
                    {formatDateTime(version.snapshot.updatedAt, dateFormat)}
                  </small>
                  <button
                    type="button"
                    className="text-button"
                    disabled={item.status === "trash"}
                    onClick={() => {
                      setSelected(version);
                      setPassword("");
                      setError("");
                    }}
                  >
                    <RotateCcw size={14} />
                    Restore this version
                  </button>
                </div>
              </li>
            );
          })}
          <li>
            <span className="timeline-marker">
              <PlusCircle size={18} />
            </span>
            <div>
              <strong>Item created</strong>
              <time>{formatDateTime(item.createdAt, dateFormat)}</time>
              {!versions.length && (
                <small>Changes saved from now on will appear here.</small>
              )}
            </div>
          </li>
        </ol>
      </details>
      <p className="timeline-encrypted">
        <LockKeyhole size={14} />
        History is encrypted locally.
      </p>
      {item.status === "trash" && (
        <p className="footnote">
          Restore this item from Trash before restoring a version.
        </p>
      )}
      {selected && (
        <Modal
          title="Restore item version"
          onClose={() => {
            if (!busy) {
              setSelected(null);
              setPassword("");
            }
          }}
        >
          <form
            className="form-stack"
            onSubmit={(event) => {
              event.preventDefault();
              setBusy(true);
              setError("");
              void request({
                action: "restore-version",
                id: item.id,
                versionId: selected.id,
                password,
              })
                .then(async () => {
                  setSelected(null);
                  await onRestored();
                })
                .catch((error) => setError((error as Error).message))
                .finally(() => {
                  setBusy(false);
                  setPassword("");
                });
            }}
          >
            <p className="muted">
              Restore the content saved on{" "}
              {formatDateTime(selected.snapshot.updatedAt, dateFormat)}. The
              current content will become a saved version. Item identity and
              Trash status will not be changed.
            </p>
            <label>
              Confirm master password
              <input
                type="password"
                autoComplete="current-password"
                required
                maxLength={1024}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <div className="button-row">
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => {
                  setSelected(null);
                  setPassword("");
                }}
              >
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                {busy ? "Restoring…" : "Restore version"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
