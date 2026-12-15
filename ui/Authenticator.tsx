import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ExternalLink,
  Plus,
  QrCode,
  ScanLine,
  Search,
  ShieldCheck,
  Star,
  Upload,
} from "lucide-react";
import type { Item } from "../core/schema";
import { matchesOrigin } from "../core/security";
import { emptyItem } from "./ItemEditor";
import { parseTotp, totp } from "../core/totp";
import type { MigratedTotpAccount } from "../core/totp-migration";
import { request } from "./api";
import { CopyButton } from "./CopyButton";
import { FilePicker } from "./FilePicker";
import { FillButton } from "./FillButton";
import { QrExportModal } from "./QrExportModal";
import { decodeTotpQrDataUrl, readAnyTotpQr } from "./read-qr";
import { Modal } from "./shared";

type LiveOtp = { code: string; remaining: number; period: number };

function formatOtp(code: string): string {
  if (code.length === 6) return `${code.slice(0, 3)} ${code.slice(3)}`;
  if (code.length === 8) return `${code.slice(0, 4)} ${code.slice(4)}`;
  return code;
}

export function Authenticator({
  items,
  siteOrigin,
  canFill = false,
  fillContext = "",
  onFillOtp,
  onSaveItems,
  onOpenItem,
}: {
  items: Item[];
  siteOrigin?: string;
  canFill?: boolean;
  fillContext?: string;
  onFillOtp: (id: string) => Promise<void>;
  onSaveItems: (items: Item[]) => Promise<void>;
  onOpenItem: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [codes, setCodes] = useState<Record<string, LiveOtp>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualAccount, setManualAccount] = useState("");
  const [manualSecret, setManualSecret] = useState("");
  const [migrationPreview, setMigrationPreview] = useState<{
    accounts: MigratedTotpAccount[];
    skipped: number;
    selected: boolean[];
  } | null>(null);
  const [exportIds, setExportIds] = useState<string[] | null>(null);

  const totpItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((i) => i.status === "active" && !!i.totp)
      .filter((i) => {
        if (!q) return true;
        return (
          i.title.toLowerCase().includes(q) ||
          i.username.toLowerCase().includes(q) ||
          i.urls.some((u) => u.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const aSite = siteOrigin
          ? a.urls.some((u) => matchesOrigin(u, siteOrigin))
          : false;
        const bSite = siteOrigin
          ? b.urls.some((u) => matchesOrigin(u, siteOrigin))
          : false;
        if (aSite !== bSite) return aSite ? -1 : 1;
        if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
        return a.title.localeCompare(b.title);
      });
  }, [items, query, siteOrigin]);

  useEffect(() => {
    let active = true;
    const compute = async () => {
      const next: Record<string, LiveOtp> = {};
      await Promise.all(
        totpItems.map(async (item) => {
          try {
            next[item.id] = await totp(item.totp);
          } catch {
            // Skip invalid TOTP strings without crashing the view
          }
        }),
      );
      if (active) setCodes(next);
    };
    void compute();
    const timer = setInterval(() => {
      void compute();
    }, 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [totpItems]);

  async function applyDecodedQr(
    result: Awaited<ReturnType<typeof readAnyTotpQr>>,
  ) {
    setError("");
    setNotice("");
    if (result.kind === "single") {
      setManualTitle(result.account.title);
      setManualAccount(result.account.username);
      setManualSecret(result.uri);
      setManualOpen(true);
      return;
    }
    setMigrationPreview({
      accounts: result.accounts,
      skipped: result.skipped,
      selected: result.accounts.map(() => true),
    });
  }

  async function handleScanTab() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const dataUrl = await request<string>({ action: "capture-tab-qr" });
      const result = await decodeTotpQrDataUrl(dataUrl);
      await applyDecodedQr(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not scan QR from this tab.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleManualSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      parseTotp(manualSecret.trim());
      const next = emptyItem("login");
      next.title = manualTitle.trim() || "Authenticator";
      next.username = manualAccount.trim();
      next.totp = manualSecret.trim();
      if (siteOrigin && siteOrigin.startsWith("https://")) {
        next.urls = [siteOrigin];
      }
      await onSaveItems([next]);
      setManualOpen(false);
      setManualTitle("");
      setManualAccount("");
      setManualSecret("");
      setNotice("Authenticator account added.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid TOTP secret or URI.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleImportMigration() {
    if (!migrationPreview) return;
    const chosen = migrationPreview.accounts.filter(
      (_, idx) => migrationPreview.selected[idx],
    );
    if (!chosen.length) {
      setError("Select at least one account to import.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const created = chosen.map((acc) => {
        const next = emptyItem("login");
        next.title = acc.title;
        next.username = acc.username;
        next.totp = acc.uri;
        return next;
      });
      await onSaveItems(created);
      setMigrationPreview(null);
      setNotice(`Imported ${created.length} authenticator account(s).`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not import authenticator accounts.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="tool-page authenticator-page"
      aria-label="Authenticator"
    >
      <div className="page-heading">
        <div>
          <h1>Authenticator</h1>
          <p>Live 2FA codes stored encrypted in your local vault.</p>
        </div>
        <span className="tool-heading-icon">
          <QrCode size={22} />
        </span>
      </div>

      <div className="auth-toolbar">
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={() => void handleScanTab()}
        >
          <ScanLine size={16} />
          Scan tab QR
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setError("");
            setManualTitle("");
            setManualAccount("");
            setManualSecret("");
            setManualOpen(true);
          }}
        >
          <Plus size={16} />
          Add manually
        </button>
        {totpItems.length > 0 && (
          <button
            type="button"
            className="secondary"
            onClick={() => setExportIds(totpItems.map((i) => i.id))}
          >
            <Upload size={16} />
            Export QR
          </button>
        )}
      </div>

      <FilePicker
        accept="image/png,image/jpeg,image/webp"
        label="Import QR image"
        hint="PNG, JPEG, WebP · otpauth:// or Google Authenticator export"
        qr
        onSelect={(file) => {
          setBusy(true);
          void readAnyTotpQr(file)
            .then((res) => applyDecodedQr(res))
            .catch((err) => {
              setError(
                err instanceof Error ? err.message : "Could not read QR image.",
              );
            })
            .finally(() => setBusy(false));
        }}
      />

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="info-box" role="status">
          <Check size={16} />
          <p>{notice}</p>
        </div>
      )}

      {totpItems.length > 0 && (
        <div className="search-wrap">
          <Search size={17} />
          <input
            aria-label="Filter authenticator accounts"
            placeholder="Filter by service or account"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      )}

      {totpItems.length ? (
        <div className="auth-otp-list">
          {totpItems.map((item) => {
            const otp = codes[item.id];
            const siteMatch =
              !!siteOrigin &&
              item.urls.some((u) => matchesOrigin(u, siteOrigin));
            const expiring = otp ? otp.remaining <= 5 : false;
            return (
              <article
                className={"auth-otp-card" + (siteMatch ? " site-match" : "")}
                key={item.id}
              >
                <div className="auth-otp-head">
                  <div className="auth-otp-meta">
                    <strong>
                      {item.favorite && (
                        <Star size={13} className="gold" aria-hidden="true" />
                      )}
                      {item.title}
                    </strong>
                    <small>{item.username || "Authenticator"}</small>
                  </div>
                  <div className="auth-otp-actions">
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Export QR for ${item.title}`}
                      title="Export QR"
                      onClick={() => setExportIds([item.id])}
                    >
                      <QrCode size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Open ${item.title}`}
                      title="Open item"
                      onClick={() => onOpenItem(item.id)}
                    >
                      <ExternalLink size={16} />
                    </button>
                  </div>
                </div>
                {otp ? (
                  <div className="auth-otp-body">
                    <code
                      className={
                        "auth-otp-code" + (expiring ? " expiring" : "")
                      }
                    >
                      {formatOtp(otp.code)}
                    </code>
                    <span
                      className={
                        "auth-otp-timer" + (expiring ? " expiring" : "")
                      }
                      aria-label={`${otp.remaining} seconds remaining`}
                    >
                      {otp.remaining}s
                    </span>
                    <CopyButton
                      value={otp.code}
                      label={`Copy code for ${item.title}`}
                    />
                    {canFill && siteMatch && (
                      <FillButton
                        label="Fill"
                        className="primary small"
                        resetKey={`${item.id}:auth:${siteOrigin}:${fillContext}`}
                        onFill={() => onFillOtp(item.id)}
                      />
                    )}
                  </div>
                ) : (
                  <p className="footnote">Invalid TOTP secret</p>
                )}
                {otp && (
                  <progress
                    className={expiring ? "expiring" : ""}
                    aria-label={`Code lifetime for ${item.title}`}
                    value={otp.remaining}
                    max={otp.period}
                  />
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="info-box">
          <ShieldCheck size={20} />
          <p>
            {query
              ? "No authenticator accounts match your filter."
              : "No 2FA secrets yet. Scan a QR code on the current tab, import a Google Authenticator QR image, or add a secret key manually."}
          </p>
        </div>
      )}

      {manualOpen && (
        <Modal
          title="Add authenticator account"
          onClose={() => setManualOpen(false)}
        >
          <form
            className="form-stack"
            onSubmit={(e) => void handleManualSave(e)}
          >
            <label>
              Service / Title
              <input
                required
                placeholder="e.g. GitHub"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
              />
            </label>
            <label>
              Account / Username (optional)
              <input
                placeholder="e.g. you@example.com"
                value={manualAccount}
                onChange={(e) => setManualAccount(e.target.value)}
              />
            </label>
            <label>
              Secret key or otpauth:// URI
              <input
                required
                placeholder="JBSWY3DPEHPK3PXP or otpauth://totp/..."
                value={manualSecret}
                onChange={(e) => setManualSecret(e.target.value)}
              />
            </label>
            <div className="button-row">
              <button
                type="button"
                className="secondary"
                onClick={() => setManualOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="primary" disabled={busy}>
                Save authenticator
              </button>
            </div>
          </form>
        </Modal>
      )}

      {migrationPreview && (
        <Modal
          title="Import Google Authenticator accounts"
          onClose={() => setMigrationPreview(null)}
        >
          <div className="form-stack">
            <p className="footnote">
              Found {migrationPreview.accounts.length} TOTP account(s)
              {migrationPreview.skipped
                ? ` (${migrationPreview.skipped} unsupported HOTP/MD5 entry skipped)`
                : ""}
              . Choose which accounts to add to this vault:
            </p>
            <div className="qr-export-select">
              {migrationPreview.accounts.map((acc, idx) => (
                <label key={idx} className="check">
                  <input
                    type="checkbox"
                    checked={migrationPreview.selected[idx] ?? false}
                    onChange={(e) => {
                      setMigrationPreview((prev) =>
                        prev
                          ? {
                              ...prev,
                              selected: prev.selected.map((v, i) =>
                                i === idx ? e.target.checked : v,
                              ),
                            }
                          : null,
                      );
                    }}
                  />
                  <span>
                    <strong>{acc.title}</strong>
                    {acc.username ? ` · ${acc.username}` : ""}
                  </span>
                </label>
              ))}
            </div>
            <div className="button-row">
              <button
                type="button"
                className="secondary"
                onClick={() => setMigrationPreview(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary"
                disabled={busy}
                onClick={() => void handleImportMigration()}
              >
                Import selected
              </button>
            </div>
          </div>
        </Modal>
      )}

      {exportIds && (
        <QrExportModal
          items={items}
          initialIds={exportIds}
          onClose={() => setExportIds(null)}
        />
      )}
    </section>
  );
}
