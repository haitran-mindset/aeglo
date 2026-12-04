import { useId, useRef, useState } from "react";
import { FileCheck2, Upload, LoaderCircle, QrCode } from "lucide-react";

export function FilePicker({
  label,
  accept,
  hint,
  disabled = false,
  loading = false,
  qr = false,
  onSelect,
}: {
  label: string;
  accept: string;
  hint: string;
  disabled?: boolean;
  loading?: boolean;
  qr?: boolean;
  onSelect: (file: File) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [filename, setFilename] = useState("");
  const Icon = loading
    ? LoaderCircle
    : qr
      ? QrCode
      : filename
        ? FileCheck2
        : Upload;
  return (
    <div className="file-picker" data-disabled={disabled || loading}>
      <input
        ref={input}
        id={id}
        hidden
        tabIndex={-1}
        type="file"
        aria-label={label}
        accept={accept}
        disabled={disabled || loading}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          setFilename(file.name);
          onSelect(file);
        }}
      />
      <button
        type="button"
        className="file-picker-action"
        disabled={disabled || loading}
        onClick={() => input.current?.click()}
        aria-label={
          qr
            ? "Import QR Code"
            : filename
              ? "Choose another file"
              : "Choose file"
        }
        aria-describedby={`${id}-hint`}
      >
        <span className="file-picker-icon">
          <Icon size={21} aria-hidden="true" />
        </span>
        <span className="file-picker-copy">
          <strong>
            {loading
              ? "Reading file…"
              : qr
                ? "Import QR Code"
                : filename
                  ? "Choose another file"
                  : "Choose file"}
          </strong>
          <span>
            {qr ? "Select a QR code image" : "Browse files on your device"}
          </span>
        </span>
        <Upload size={16} className="file-picker-browse" aria-hidden="true" />
      </button>
      <p id={`${id}-hint`} className="file-picker-hint">
        {hint}
      </p>
      {filename && (
        <p className="file-picker-name" title={filename} aria-live="polite">
          <FileCheck2 size={14} aria-hidden="true" />
          <span>{filename}</span>
        </p>
      )}
    </div>
  );
}
