import { AppSelect } from "./AppSelect";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  LockKeyhole,
  HardDrive,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { Shield } from "./shared";
import { request } from "./api";
import type { Snapshot } from "../core/vault-service";
export function Auth({
  state,
  onDone,
  onRestore,
  onCancel,
  forceCreate = false,
  preferredId,
}: {
  state: Snapshot;
  onDone: () => Promise<void>;
  onRestore: () => void;
  onCancel?: () => void;
  forceCreate?: boolean;
  preferredId?: string;
}) {
  const [create, setCreate] = useState(forceCreate || !state.vaults.length),
    [welcome, setWelcome] = useState(!state.vaults.length),
    [name, setName] = useState("Personal vault"),
    [id, setId] = useState(
      state.vaults.some((v) => v.id === preferredId)
        ? preferredId!
        : (state.vaults[0]?.id ?? ""),
    ),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [ack, setAck] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (create && password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await request(
        create
          ? { action: "create", name, password }
          : { action: "unlock", id, password },
      );
      setPassword("");
      setConfirm("");
      await onDone();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <div className="auth-brand">
        <Shield />
        <span>Aeglo</span>
      </div>
      {welcome ? (
        <>
          <div className="welcome-art">
            <div className="orbit" />
            <Shield className="hero-shield" />
            <div className="dune dune-one" />
            <div className="dune dune-two" />
          </div>
          <h1>Privacy is golden.</h1>
          <p className="auth-subtitle">
            Your passwords. Your device.
            <br />A little more peace of mind.
          </p>
          <div className="trust-row">
            <span>
              <ShieldCheck size={16} />
              Encrypted
            </span>
            <span>
              <HardDrive size={16} />
              Local-first
            </span>
          </div>
          <button className="primary wide" onClick={() => setWelcome(false)}>
            Create your vault <ArrowRight size={17} />
          </button>
          <button className="text-button centered" onClick={onRestore}>
            Restore an encrypted backup
          </button>
          <p className="footnote">No account. No cloud. No tracking.</p>
        </>
      ) : (
        <>
          <div className="auth-lock">
            <LockKeyhole size={27} />
          </div>
          <h1>{create ? "A safe place for your secrets." : "Welcome back."}</h1>
          <p className="auth-subtitle">
            {create
              ? "One master password. Everything stays yours."
              : "Unlock your vault to pick up where you left off."}
          </p>
          <form
            onSubmit={(e) => {
              void submit(e);
            }}
            className="form-stack"
          >
            {create ? (
              <label>
                Vault name
                <input
                  autoFocus
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            ) : (
              state.vaults.length > 1 && (
                <label>
                  Vault
                  <AppSelect
                    aria-label="Vault"
                    value={id}
                    onValueChange={(value) => setId(value)}
                  >
                    {state.vaults.map((v, index) => (
                      <option key={v.id} value={v.id}>
                        Vault {index + 1} · {v.id.slice(0, 8)}
                      </option>
                    ))}
                  </AppSelect>
                </label>
              )
            )}
            <label>
              Master password
              <div className="input-actions">
                <input
                  aria-label="Master password"
                  autoFocus={!create}
                  type={show ? "text" : "password"}
                  autoComplete={create ? "new-password" : "current-password"}
                  required
                  minLength={create ? 14 : 1}
                  maxLength={1024}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Toggle master password visibility"
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            {create && (
              <>
                <div
                  className="master-strength"
                  role="meter"
                  aria-label="Master password length guidance"
                  aria-valuemin={0}
                  aria-valuemax={5}
                  aria-valuenow={Math.min(5, Math.floor(password.length / 5))}
                  aria-valuetext={`${password.length} characters; minimum 14`}
                >
                  {Array.from({ length: 5 }, (_, index) => (
                    <span
                      key={index}
                      data-filled={password.length >= (index + 1) * 5}
                    />
                  ))}
                </div>
                <small className="muted">
                  Use at least 14 characters. A long, unique passphrase is best.
                </small>
                <label>
                  Confirm master password
                  <input
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    required
                    checked={ack}
                    onChange={(e) => setAck(e.target.checked)}
                  />
                  I understand Aeglo cannot reset my master password. Removing
                  the extension or browser profile can erase my vault. I will
                  keep an encrypted backup.
                </label>
              </>
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="primary wide" disabled={busy}>
              {busy
                ? "Deriving encryption key…"
                : create
                  ? "Create vault"
                  : "Unlock vault"}
              <ArrowRight size={17} />
            </button>
          </form>
          <button className="text-button centered" onClick={onRestore}>
            Restore an encrypted backup
          </button>
          {!forceCreate && state.vaults.length > 0 && (
            <button
              className="text-button centered"
              onClick={() => {
                setCreate(!create);
                setError("");
                setPassword("");
              }}
            >
              {create ? "Unlock existing vault" : "Create another vault"}
            </button>
          )}
          {onCancel && (
            <button className="text-button centered" onClick={onCancel}>
              Cancel
            </button>
          )}
          <p className="footnote">
            <LockKeyhole size={12} /> Your master password never leaves this
            device.
          </p>
        </>
      )}
    </div>
  );
}
