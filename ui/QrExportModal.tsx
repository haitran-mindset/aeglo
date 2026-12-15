import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { ChevronLeft, ChevronRight, LockKeyhole, QrCode } from "lucide-react";
import type { Item } from "../core/schema";
import { buildOtpAuthUri } from "../core/totp";
import { buildOtpAuthMigrationBatches } from "../core/totp-migration";
import { request } from "./api";
import { Modal } from "./shared";

export function QrExportModal({
  items,
  onClose,
  initialIds,
}: {
  items: Item[];
  onClose: () => void;
  initialIds?: string[];
}) {
  const totpItems = useMemo(() => items.filter((i) => !!i.totp), [items]);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    initialIds?.length
      ? initialIds
      : totpItems.length === 1
        ? [totpItems[0]!.id]
        : totpItems.map((i) => i.id),
  );
  const [password, setPassword] = useState("");
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"single" | "migration">(() =>
    totpItems.length > 1 && (!initialIds || initialIds.length > 1)
      ? "migration"
      : "single",
  );
  const [batchIndex, setBatchIndex] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState("");

  const chosen = useMemo(
    () => totpItems.filter((i) => selectedIds.includes(i.id)),
    [totpItems, selectedIds],
  );

  const payloads = useMemo(() => {
    if (!verified || !chosen.length) return [];
    if (mode === "single" || chosen.length === 1) {
      return chosen.map((item) => ({
        title: item.title,
        subtitle: item.username || "TOTP",
        uri: buildOtpAuthUri(item.totp, {
          issuer: item.title,
          label: item.username || item.title,
        }),
      }));
    }
    const batches = buildOtpAuthMigrationBatches(
      chosen.map((item) => ({
        input: item.totp,
        issuer: item.title,
        label: item.username || item.title,
      })),
    );
    return batches.map((uri, idx) => ({
      title: `Google Authenticator batch ${idx + 1} of ${batches.length}`,
      subtitle: `${chosen.length} account(s) total`,
      uri,
    }));
  }, [verified, chosen, mode]);

  const safeIndex = payloads.length
    ? Math.min(batchIndex, payloads.length - 1)
    : 0;
  const current = payloads[safeIndex];

  useEffect(() => {
    let active = true;
    if (!verified || !current) {
      setQrDataUrl("");
      return;
    }
    void QRCode.toDataURL(current.uri, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setError("Could not generate QR code for this entry.");
      });
    return () => {
      active = false;
    };
  }, [verified, current]);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await request({ action: "verify-totp-export", password });
      setPassword("");
      setVerified(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Master password verification failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Export Authenticator QR" onClose={onClose}>
      {!verified ? (
        <form className="form-stack" onSubmit={(e) => void handleVerify(e)}>
          <p className="footnote">
            Verify your master password before revealing 2FA secret QR codes.
            Anyone who scans these codes can generate your one-time passwords.
          </p>
          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}
          <label>
            Master password
            <input
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              maxLength={1024}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <div className="button-row">
            <button type="button" className="secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary"
              disabled={busy || !password}
            >
              <LockKeyhole size={16} />
              Verify and show QR
            </button>
          </div>
        </form>
      ) : (
        <div className="form-stack">
          {totpItems.length > 1 && (
            <>
              <div className="qr-export-modes">
                <button
                  type="button"
                  className={
                    mode === "migration" ? "primary small" : "secondary small"
                  }
                  onClick={() => {
                    setMode("migration");
                    setBatchIndex(0);
                  }}
                >
                  Google Auth batch
                </button>
                <button
                  type="button"
                  className={
                    mode === "single" ? "primary small" : "secondary small"
                  }
                  onClick={() => {
                    setMode("single");
                    setBatchIndex(0);
                  }}
                >
                  Individual QR
                </button>
              </div>
              <div
                className="qr-export-select"
                role="group"
                aria-label="Accounts to export"
              >
                {totpItems.map((item) => {
                  const checked = selectedIds.includes(item.id);
                  return (
                    <label key={item.id} className="check">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setBatchIndex(0);
                          setSelectedIds((prev) =>
                            e.target.checked
                              ? [...prev, item.id]
                              : prev.filter((id) => id !== item.id),
                          );
                        }}
                      />
                      <span>
                        {item.title}
                        {item.username ? ` (${item.username})` : ""}
                      </span>
                    </label>
                  );
                })}
              </div>
            </>
          )}
          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}
          {current && qrDataUrl ? (
            <div className="qr-preview-box">
              <img
                src={qrDataUrl}
                alt={`Authenticator QR for ${current.title}`}
                width={220}
                height={220}
              />
              <strong>{current.title}</strong>
              <small>{current.subtitle}</small>
              {payloads.length > 1 && (
                <div className="qr-batch-nav">
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Previous QR"
                    disabled={safeIndex === 0}
                    onClick={() => setBatchIndex((i) => Math.max(0, i - 1))}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span>
                    {safeIndex + 1} / {payloads.length}
                  </span>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Next QR"
                    disabled={safeIndex >= payloads.length - 1}
                    onClick={() =>
                      setBatchIndex((i) => Math.min(payloads.length - 1, i + 1))
                    }
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="info-box">
              <QrCode size={18} />
              <p>
                Select at least one authenticator item to generate a QR code.
              </p>
            </div>
          )}
          <p className="footnote">
            Keep this screen private. Scan with Google Authenticator or another
            TOTP app, then close this dialog.
          </p>
          <div className="button-row">
            <button type="button" className="primary" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
