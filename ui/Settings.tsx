import { formatDateTime } from "./format-date";
import { TemplateManager } from "./TemplateManager";
import { AppSelect } from "./AppSelect";
import { useEffect, useState } from "react";
import {
  Download,
  Upload,
  LockKeyhole,
  ChevronRight,
  Sun,
  Moon,
  Monitor,
  Plus,
  Trash2,
  Palette,
  SlidersHorizontal,
  ShieldCheck,
  Globe,
  Database,
  Vault,
  Keyboard,
  Pencil,
  PanelRightOpen,
  History,
  LayoutTemplate,
} from "lucide-react";
import { browser } from "wxt/browser";
import { categories } from "./shared";
import type { Snapshot } from "../core/vault-service";
import { request } from "./api";
import { Modal } from "./shared";
import type { DataMode } from "./DataManager";
export function Settings({
  state,
  refresh,
  onData,
  onCreate,
  onLock,
}: {
  state: Snapshot;
  refresh: () => Promise<void>;
  onData: (mode: DataMode) => void;
  onCreate: () => void;
  onLock: () => void;
}) {
  const data = state.data!,
    [templatesOpen, setTemplatesOpen] = useState(false),
    [error, setError] = useState(""),
    [sensitive, setSensitive] = useState<"change" | "delete" | "rename" | null>(
      null,
    ),
    [current, setCurrent] = useState(""),
    [replacement, setReplacement] = useState(""),
    [confirm, setConfirm] = useState(""),
    [name, setName] = useState(data.name),
    [busy, setBusy] = useState(false),
    [windowId, setWindowId] = useState<number | undefined>(),
    [origins, setOrigins] = useState<string[]>([]),
    [storage, setStorage] = useState<StorageEstimate | null>(null);
  useEffect(() => {
    let active = true;
    void browser.windows
      .getCurrent()
      .then((window) => {
        if (active) setWindowId(window.id);
      })
      .catch(() => undefined);
    void browser.permissions
      .getAll()
      .then((p) => {
        if (active) setOrigins(p.origins ?? []);
      })
      .catch(() => undefined);
    void navigator.storage
      .estimate()
      .then((s) => {
        if (active) setStorage(s);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  async function revoke(origin: string) {
    try {
      const removed = await browser.permissions.remove({ origins: [origin] });
      if (!removed) throw new Error("Permission could not be removed.");
      const scripts = await browser.scripting.getRegisteredContentScripts();
      const ids = scripts
        .filter((s) => s.matches?.includes(origin))
        .map((s) => s.id);
      if (ids.length) await browser.scripting.unregisterContentScripts({ ids });
      setOrigins((await browser.permissions.getAll()).origins ?? []);
    } catch {
      setError("Could not revoke website access. Try again.");
    }
  }
  async function update(patch: Partial<typeof data.preferences>) {
    try {
      await request({
        action: "preferences",
        preferences: { ...data.preferences, ...patch },
      });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function action() {
    setError("");
    setBusy(true);
    try {
      if (sensitive === "change") {
        if (replacement !== confirm)
          throw new Error("New passwords do not match.");
        await request({ action: "change-password", current, replacement });
      } else if (sensitive === "delete") {
        if (confirm !== "DELETE") throw new Error("Type DELETE to confirm.");
        await request({ action: "delete-vault", password: current });
      } else await request({ action: "rename", name });
      setSensitive(null);
      setCurrent("");
      setReplacement("");
      setConfirm("");
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="tool-page settings-page">
      <div className="page-heading">
        <div>
          <h1>Settings</h1>
          <p>Your vault, your preferences.</p>
        </div>
      </div>
      <div className="settings-vault-summary">
        <span className="settings-vault-icon">
          <Vault size={25} />
        </span>
        <div>
          <strong>{data.name}</strong>
          <p>Personal vault · Stored on this device</p>
        </div>
        <ShieldCheck size={22} aria-hidden="true" />
      </div>
      <div className="settings-grid">
        <div className="settings-section">
          <div className="settings-section-heading">
            <span>
              <Palette size={18} />
            </span>
            <div>
              <h2>Appearance</h2>
              <p>Choose how Aeglo looks.</p>
            </div>
          </div>
          <div className="segmented">
            {(
              [
                { key: "light", icon: Sun, label: "Light" },
                { key: "dark", icon: Moon, label: "Dark" },
                { key: "system", icon: Monitor, label: "System" },
              ] as const
            ).map(({ key, icon: Icon, label }) => (
              <button
                key={key}
                aria-pressed={data.preferences.theme === key}
                className={data.preferences.theme === key ? "active" : ""}
                onClick={() => {
                  void update({ theme: key });
                }}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="settings-section">
          <div className="settings-section-heading">
            <span>
              <SlidersHorizontal size={18} />
            </span>
            <div>
              <h2>General</h2>
              <p>Start with the view that works for you.</p>
            </div>
          </div>
          <label className="setting-line">
            Default view
            <AppSelect
              aria-label="Default view"
              value={data.preferences.defaultView}
              onValueChange={(value) => {
                void update({
                  defaultView: value as typeof data.preferences.defaultView,
                });
              }}
            >
              {["vault", "generator", "security", "settings"].map((value) => (
                <option key={value} value={value}>
                  {value.charAt(0).toUpperCase() + value.slice(1)}
                </option>
              ))}
            </AppSelect>
          </label>
          <label className="setting-line">
            Default category
            <AppSelect
              aria-label="Default category"
              value={data.preferences.defaultCategory}
              onValueChange={(value) => {
                void update({
                  defaultCategory:
                    value as typeof data.preferences.defaultCategory,
                });
              }}
            >
              <option value="all">All items</option>
              {categories.map((c) => (
                <option value={c.type} key={c.type}>
                  {c.label}
                </option>
              ))}
            </AppSelect>
          </label>
          <label className="setting-line">
            Date format
            <AppSelect
              aria-label="Date format"
              value={data.preferences.dateFormat}
              onValueChange={(value) => {
                void update({
                  dateFormat: value as typeof data.preferences.dateFormat,
                });
              }}
            >
              <option value="locale">English (local time)</option>
              <option value="iso">ISO 8601</option>
            </AppSelect>
          </label>
          <button
            aria-label="Configure keyboard shortcuts"
            className="settings-link"
            onClick={() => {
              void browser.tabs.create({
                url: "chrome://extensions/shortcuts",
              });
            }}
          >
            <Keyboard size={17} />
            <span>
              <strong>Configure keyboard shortcuts</strong>
              <small>Choose shortcuts in your browser.</small>
            </span>
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="settings-section">
          <div className="settings-section-heading">
            <span>
              <ShieldCheck size={18} />
            </span>
            <div>
              <h2>Security</h2>
              <p>Control when your vault locks.</p>
            </div>
          </div>
          <label className="setting-line">
            Auto-lock after
            <AppSelect
              aria-label="Auto-lock after"
              value={data.preferences.autoLockMinutes}
              onValueChange={(value) => {
                void update({ autoLockMinutes: Number(value) });
              }}
            >
              {[1, 5, 10, 15, 30, 60].map((n) => (
                <option key={n} value={n}>
                  {n} minute{n > 1 ? "s" : ""}
                </option>
              ))}
            </AppSelect>
          </label>
          <label className="check setting-line setting-toggle">
            Lock when system is idle
            <input
              type="checkbox"
              checked={data.preferences.lockOnIdle}
              onChange={(e) => {
                void update({ lockOnIdle: e.target.checked });
              }}
            />
          </label>
          <button
            aria-label="Change master password"
            className="settings-link"
            onClick={() => {
              setSensitive("change");
              setError("");
            }}
          >
            <LockKeyhole size={17} />
            <span>
              <strong>Change master password</strong>
              <small>Protect your vault with a new master password.</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button
            aria-label="Lock vault now"
            className="settings-link"
            onClick={onLock}
          >
            <LockKeyhole size={17} />
            <span>
              <strong>Lock vault now</strong>
              <small>Close access to your secrets on this device.</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <p className="footnote">
            A browser restart or background restart always locks your vault.
            Clipboard auto-clearing is unavailable without clipboard-read
            access; Aeglo does not overwrite a newer clipboard.
          </p>
        </div>
        <div className="settings-section">
          <div className="settings-section-heading">
            <span>
              <Globe size={18} />
            </span>
            <div>
              <h2>Browser integration</h2>
              <p>Decide how Aeglo works on websites.</p>
            </div>
          </div>
          <button
            className="settings-link"
            disabled={windowId === undefined}
            onClick={() => {
              if (windowId !== undefined)
                void browser.sidePanel
                  .open({ windowId })
                  .catch(() =>
                    setError(
                      "Could not open the side panel. Try again from the browser toolbar.",
                    ),
                  );
            }}
          >
            <PanelRightOpen size={18} />
            <span>
              <strong>Open Browser Side Panel</strong>
              <small>Keep Aeglo beside the website you are using.</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <label className="check setting-line setting-toggle">
            Allow manual autofill
            <input
              type="checkbox"
              checked={data.preferences.autofill}
              onChange={(e) => {
                void update({ autofill: e.target.checked });
              }}
            />
          </label>
          <label className="check setting-line setting-toggle">
            Offer to save submitted logins
            <input
              type="checkbox"
              checked={data.preferences.autosave}
              onChange={(e) => {
                void update({ autosave: e.target.checked });
              }}
            />
          </label>
          <p className="footnote">
            Autofill uses exact HTTPS origin matching. Enable Aeglo on each
            website from the Vault tab. Website access does not change the
            autosave setting. Captures are temporary and require your
            confirmation.
          </p>
          {data.preferences.ignoredOrigins.map((origin) => (
            <div className="setting-line" key={origin}>
              <span>{origin}</span>
              <button
                className="text-button"
                onClick={() => {
                  void update({
                    ignoredOrigins: data.preferences.ignoredOrigins.filter(
                      (o) => o !== origin,
                    ),
                  });
                }}
              >
                Stop ignoring
              </button>
            </div>
          ))}
        </div>
        {origins.length > 0 && (
          <div className="settings-section">
            <div className="settings-section-heading">
              <span>
                <Globe size={18} />
              </span>
              <div>
                <h2>Website access</h2>
                <p>Manage the websites you have enabled.</p>
              </div>
            </div>
            {origins.map((origin) => (
              <div className="setting-line" key={origin}>
                <small>{origin}</small>
                <button
                  className="text-button"
                  onClick={() => {
                    void revoke(origin);
                  }}
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="settings-section">
          <div className="settings-section-heading">
            <span>
              <History size={18} />
            </span>
            <div>
              <h2>Item history &amp; templates</h2>
              <p>Keep useful versions and create your own item structure.</p>
            </div>
          </div>
          <label className="setting-line">
            Saved versions per item
            <AppSelect
              aria-label="Saved versions per item"
              value={data.preferences.historyLimit}
              onValueChange={(value) => {
                void update({ historyLimit: Number(value) as 5 | 10 | 20 });
              }}
            >
              <option value={5}>5 versions</option>
              <option value={10}>10 versions</option>
              <option value={20}>20 versions</option>
            </AppSelect>
          </label>
          <label className="setting-line">
            Keep history for
            <AppSelect
              aria-label="Keep history for"
              value={data.preferences.historyRetentionDays}
              onValueChange={(value) => {
                void update({
                  historyRetentionDays: Number(value) as 30 | 90 | 180,
                });
              }}
            >
              <option value={30}>30 days</option>
              <option value={90}>90 days</option>
              <option value={180}>180 days</option>
            </AppSelect>
          </label>
          <p className="footnote">
            Reducing these limits removes older versions from this vault.
            Cleanup runs while unlocked and on the next unlock. Existing backup
            files are unchanged.
          </p>
          <button
            type="button"
            className="settings-link"
            aria-label="Manage item templates"
            onClick={() => setTemplatesOpen(true)}
          >
            <LayoutTemplate size={18} />
            <span>
              <strong>Custom Item Templates</strong>
              <small>Create reusable field structures for your items.</small>
            </span>
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="settings-section">
          <div className="settings-section-heading">
            <span>
              <Database size={18} />
            </span>
            <div>
              <h2>Data &amp; Backup</h2>
              <p>Your data stays yours.</p>
            </div>
          </div>
          <div className="backup-summary">
            <div className="backup-summary-heading">
              <strong>
                <ShieldCheck size={18} />
                Local vault
              </strong>
              {storage && (
                <small>
                  {((storage.usage ?? 0) / 1024).toFixed(1)} KiB browser storage
                  used
                </small>
              )}
            </div>
            <p>Last backup requested</p>
            <p>
              {data.preferences.lastBackupRequestedAt
                ? formatDateTime(
                    data.preferences.lastBackupRequestedAt,
                    data.preferences.dateFormat,
                  )
                : "No backup requested yet"}
            </p>
            <button className="primary" onClick={() => onData("backup")}>
              <Download size={17} />
              Back up now
            </button>
            <small>Check the downloaded file separately.</small>
          </div>
          <h3 className="settings-subheading">Backup &amp; recovery</h3>
          <button
            aria-label="Encrypted backup"
            className="settings-link"
            onClick={() => onData("backup")}
          >
            <Download size={17} />
            <span>
              <strong>Encrypted backup</strong>
              <small>Save a protected copy of your vault.</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button
            aria-label="Restore backup"
            className="settings-link"
            onClick={() => onData("restore")}
          >
            <Upload size={17} />
            <span>
              <strong>Restore backup</strong>
              <small>Recover your vault from a backup file.</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <h3 className="settings-subheading">Data migration</h3>
          <button
            aria-label="Import passwords"
            className="settings-link"
            onClick={() => onData("import")}
          >
            <Upload size={17} />
            <span>
              <strong>Import passwords</strong>
              <small>Move passwords from another manager.</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button
            aria-label="Plaintext export"
            className="settings-link"
            onClick={() => onData("export")}
          >
            <Download size={17} />
            <span>
              <strong>Plaintext export</strong>
              <small>Export an unencrypted copy of your data.</small>
            </span>
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="settings-section">
          <div className="settings-section-heading">
            <span>
              <Vault size={18} />
            </span>
            <div>
              <h2>Vault management</h2>
              <p>Manage {data.name}.</p>
            </div>
          </div>
          <button
            aria-label="Rename vault"
            className="settings-link"
            onClick={() => {
              setSensitive("rename");
              setError("");
            }}
          >
            <Pencil size={17} />
            <span>
              <strong>Rename vault</strong>
              <small>Give this vault a different name.</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button
            aria-label="Create another vault"
            className="settings-link"
            onClick={onCreate}
          >
            <Plus size={17} />
            <span>
              <strong>Create another vault</strong>
              <small>Keep another collection of secrets separately.</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button
            aria-label="Delete this vault"
            className="settings-link danger"
            onClick={() => {
              setSensitive("delete");
              setError("");
            }}
          >
            <Trash2 size={17} />
            <span>
              <strong>Delete this vault</strong>
              <small>Permanently remove this local vault.</small>
            </span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <div className="about settings-about">
        <strong>Aeglo {browser.runtime.getManifest().version}</strong>
        <p>Privacy is golden.</p>
        <p>Local-first · No account · No tracking</p>
        <p className="footnote">
          Independent security review is required before relying on Aeglo for
          important real secrets. Back up regularly.
        </p>
      </div>
      {templatesOpen && (
        <TemplateManager
          templates={data.templates ?? []}
          refresh={refresh}
          onClose={() => setTemplatesOpen(false)}
        />
      )}
      {error && !sensitive && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {sensitive && (
        <Modal
          title={
            sensitive === "change"
              ? "Change master password"
              : sensitive === "delete"
                ? "Delete vault permanently"
                : "Rename vault"
          }
          onClose={() => {
            if (!busy) setSensitive(null);
          }}
        >
          <form
            className="form-stack"
            onSubmit={(e) => {
              e.preventDefault();
              void action();
            }}
          >
            {sensitive === "rename" ? (
              <label>
                Name
                <input
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            ) : (
              <>
                <p className="muted">
                  {sensitive === "delete"
                    ? "This removes the local encrypted vault. A separate encrypted backup can still restore it. Physical erasure from storage cannot be guaranteed."
                    : "Your vault key will be protected with the new password. You will need to unlock again."}
                </p>
                <label>
                  Current master password
                  <input
                    autoFocus
                    required
                    type="password"
                    value={current}
                    onChange={(e) => setCurrent(e.target.value)}
                  />
                </label>
                {sensitive === "change" && (
                  <label>
                    New master password
                    <input
                      required
                      type="password"
                      minLength={14}
                      maxLength={1024}
                      value={replacement}
                      onChange={(e) => setReplacement(e.target.value)}
                    />
                  </label>
                )}
                <label>
                  {sensitive === "change"
                    ? "Confirm new password"
                    : "Type DELETE"}
                  <input
                    required
                    type={sensitive === "change" ? "password" : "text"}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </label>
              </>
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button
              className={sensitive === "delete" ? "destructive" : "primary"}
              disabled={busy}
            >
              {busy ? "Processing…" : "Confirm"}
            </button>
          </form>
        </Modal>
      )}
    </section>
  );
}
