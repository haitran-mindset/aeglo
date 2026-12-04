import { useEffect, useRef, useState } from "react";
import { Check, LoaderCircle, WandSparkles } from "lucide-react";

export function FillButton({
  label = "Autofill",
  onFill,
  disabled = false,
  className = "fill-button",
  resetKey,
  wide = false,
}: {
  label?: string;
  onFill: () => Promise<unknown>;
  disabled?: boolean;
  className?: string;
  resetKey: string;
  wide?: boolean;
}) {
  const [phase, setPhase] = useState<"idle" | "pending" | "success">("idle"),
    [error, setError] = useState("");
  const generation = useRef(0),
    working = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    generation.current++;
    working.current = false;
    setPhase("idle");
    setError("");
    return () => {
      generation.current++;
      clearTimeout(timer.current);
    };
  }, [resetKey]);
  async function fill() {
    if (working.current) return;
    const started = ++generation.current;
    working.current = true;
    clearTimeout(timer.current);
    setError("");
    setPhase("pending");
    try {
      await onFill();
      if (started !== generation.current) return;
      setPhase("success");
      timer.current = setTimeout(() => {
        if (started === generation.current) setPhase("idle");
      }, 2000);
    } catch (error) {
      if (started !== generation.current) return;
      setPhase("idle");
      setError(
        error instanceof Error
          ? error.message
          : "Could not fill. Check the website and retry.",
      );
    } finally {
      if (started === generation.current) working.current = false;
    }
  }
  return (
    <span className={wide ? "fill-feedback wide" : "fill-feedback"}>
      <button
        type="button"
        className={className}
        aria-label={label}
        disabled={disabled || phase === "pending"}
        data-fill-state={phase}
        onClick={() => {
          void fill();
        }}
      >
        {phase === "success" ? (
          <Check size={16} />
        ) : phase === "pending" ? (
          <LoaderCircle size={16} className="fill-spinner" />
        ) : (
          <WandSparkles size={16} />
        )}
        {phase === "pending"
          ? "Filling…"
          : phase === "success"
            ? "Filled"
            : label}
      </button>
      <span className="sr-only" aria-live="polite">
        {phase === "success" ? "Form filled. It has not been submitted." : ""}
      </span>
      {error && (
        <small className="fill-error" role="alert">
          {error}
        </small>
      )}
    </span>
  );
}
