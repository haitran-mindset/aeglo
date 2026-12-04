import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { copy } from "./api";

export function CopyButton({
  value,
  label,
  className = "icon-button",
  text,
  disabled = false,
}: {
  value: string;
  label: string;
  className?: string;
  text?: string;
  disabled?: boolean;
}) {
  const [copied, setCopied] = useState(false),
    [error, setError] = useState("");
  const generation = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    generation.current++;
    setCopied(false);
    setError("");
    return () => {
      generation.current++;
      clearTimeout(timer.current);
    };
  }, [value]);
  async function handleCopy() {
    const current = ++generation.current;
    clearTimeout(timer.current);
    setError("");
    try {
      await copy(value);
      if (current !== generation.current) return;
      setCopied(true);
      timer.current = setTimeout(() => {
        if (current === generation.current) setCopied(false);
      }, 2000);
    } catch {
      if (current === generation.current) {
        setCopied(false);
        setError("Clipboard unavailable");
      }
    }
  }
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={label}
        title={label}
        data-copied={copied}
        disabled={disabled}
        onClick={() => {
          void handleCopy();
        }}
      >
        {copied ? <Check size={17} /> : <Copy size={17} />} {text}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied" : ""}
      </span>
      {error && (
        <small className="copy-error" role="alert">
          {error}
        </small>
      )}
    </>
  );
}
