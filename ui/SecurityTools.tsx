import { formatDateTime, type DateDisplayFormat } from "./format-date";
import { useEffect, useRef, useState } from "react";
import { Activity, ShieldCheck, ScanLine, CheckCircle2 } from "lucide-react";
import type { SecurityActivity } from "../core/schema";
import { request } from "./api";
const labels: Record<SecurityActivity["kind"], string> = {
  "vault-created": "Vault created",
  "vault-unlocked": "Vault unlocked",
  "vault-updated": "Vault data updated",
  "verification-succeeded": "Sensitive access verified",
  "export-requested": "Plaintext export requested",
  "backup-requested": "Encrypted backup requested",
  "integrity-checked": "Vault integrity checked",
  "password-changed": "Master password changed",
  "items-deleted": "Items permanently deleted",
  "autofill-completed": "Autofill completed",
  "version-restored": "Item version restored",
  "retention-cleanup": "Expired history and trash cleaned up",
  "template-saved": "Item template saved",
  "template-deleted": "Item template removed",
};
export function SecurityTools({
  activity,
  refresh,
  dateFormat = "locale",
}: {
  activity: SecurityActivity[];
  dateFormat?: DateDisplayFormat;
  refresh: () => Promise<void>;
}) {
  const [result, setResult] = useState<{
    checkedAt: number;
    items: number;
    bytes: number;
    revision: number;
  } | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  return (
    <div className="security-tools">
      <section className="settings-section health-section">
        <div className="settings-section-heading">
          <span>
            <ScanLine size={20} />
          </span>
          <div>
            <h2>Vault Integrity Check</h2>
            <p>Authenticate the encrypted data stored on this device.</p>
          </div>
        </div>
        <p className="footnote">
          Checks authenticated encryption and the data structure of this vault.
          This does not detect restoration of an older valid backup or check
          your backup files.
        </p>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            setError("");
            setResult(null);
            void request<NonNullable<typeof result>>({
              action: "integrity-check",
            })
              .then(async (value) => {
                if (alive.current) setResult(value);
                await refresh();
              })
              .catch((error) => {
                if (alive.current) setError((error as Error).message);
              })
              .finally(() => {
                if (alive.current) setBusy(false);
              });
          }}
        >
          <ShieldCheck size={17} />
          {busy ? "Checking vault…" : "Check integrity"}
        </button>
        {result && (
          <p className="success" role="status">
            <CheckCircle2 size={16} /> Authenticated {result.items} items ·
            Revision {result.revision} ·{" "}
            {formatDateTime(result.checkedAt, dateFormat)}
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>
      <section className="settings-section health-section">
        <div className="settings-section-heading">
          <span>
            <Activity size={20} />
          </span>
          <div>
            <h2>Security Activity</h2>
            <p>Local history, without secret values.</p>
          </div>
        </div>
        <p className="footnote">
          The latest 200 successful recorded actions, encrypted with this vault.
          No titles, usernames, URLs or secret values. Restoring a backup also
          restores its history; this is not a tamper-proof audit trail.
        </p>
        {!activity.length ? (
          <p className="muted">No activity recorded yet.</p>
        ) : (
          <details className="activity-history">
            <summary>View activity ({activity.length})</summary>
            <ol>
              {[...activity].reverse().map((entry, index) => (
                <li key={`${entry.at}-${index}`}>
                  <span>{labels[entry.kind]}</span>
                  <time dateTime={new Date(entry.at).toISOString()}>
                    {formatDateTime(entry.at, dateFormat)}
                  </time>
                </li>
              ))}
            </ol>
          </details>
        )}
      </section>
    </div>
  );
}
