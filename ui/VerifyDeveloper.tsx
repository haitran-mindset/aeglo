import { useState, type ReactNode } from "react";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { Modal } from "./shared";
import { request } from "./api";

// A second user verification before exposing developer values in an unlocked UI.
// This does not claim to hide vault data from the authenticated extension process.
export function VerifyDeveloper({
  id,
  children,
  onClose,
}: {
  id: string;
  children: ReactNode;
  onClose?: () => void;
}) {
  const [verified, setVerified] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (verified) return children;
  const content = (
    <section className="sensitive-verification">
      <span className="tool-heading-icon">
        <LockKeyhole size={25} />
      </span>
      <h2>Verify to access this secret</h2>
      <p>
        Enter your master password before viewing, copying or editing developer
        secrets. Access lasts for this view.
      </p>
      <form
        className="form-stack"
        onSubmit={(event) => {
          event.preventDefault();
          setBusy(true);
          setError("");
          void request({ action: "verify-developer", id, password })
            .then(() => setVerified(true))
            .catch((error) => setError((error as Error).message))
            .finally(() => {
              setPassword("");
              setBusy(false);
            });
        }}
      >
        <label>
          Master password
          <input
            type="password"
            required
            maxLength={1024}
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy}>
          <ShieldCheck size={17} />
          {busy ? "Verifying…" : "Verify access"}
        </button>
      </form>
    </section>
  );
  return onClose ? (
    <Modal title="Verify developer access" onClose={onClose}>
      {content}
    </Modal>
  ) : (
    content
  );
}
