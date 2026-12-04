import { FillButton } from "./FillButton";
import { useState } from "react";
import {
  RefreshCw,
  Sparkles,
  KeyRound,
  AlignLeft,
  Hash,
  ArrowRight,
} from "lucide-react";
import {
  defaultGenerator,
  generate,
  words,
  type GeneratorOptions,
} from "../core/generator";
import { CopyButton } from "./CopyButton";
import { ToggleGroup, ToggleGroupItem } from "./components/toggle-group";
export function Generator({
  onUse,
  onFill,
  siteOrigin,
  fillContext = 0,
}: {
  onUse: (password: string) => void;
  onFill?: (password: string) => Promise<void>;
  siteOrigin?: string;
  fillContext?: number;
}) {
  const [options, setOptions] = useState(defaultGenerator),
    [result, setResult] = useState(() => generate(defaultGenerator)),
    [error, setError] = useState("");
  function update(next: GeneratorOptions) {
    setOptions(next);
    try {
      setResult(generate(next));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <section className="tool-page generator-page">
      <div className="page-heading">
        <div>
          <h1>Password generator</h1>
          <p>Make your next password a strong one.</p>
        </div>
        <span className="tool-heading-icon">
          <Sparkles />
        </span>
      </div>
      <ToggleGroup
        type="single"
        value={options.mode}
        className="generator-modes"
        onValueChange={(mode) => {
          if (mode === "password" || mode === "passphrase" || mode === "pin")
            update({ ...options, mode, length: mode === "pin" ? 6 : 24 });
        }}
        aria-label="Generator mode"
      >
        <ToggleGroupItem value="password">
          <KeyRound />
          Password
        </ToggleGroupItem>
        <ToggleGroupItem value="passphrase">
          <AlignLeft />
          Passphrase
        </ToggleGroupItem>
        <ToggleGroupItem value="pin">
          <Hash />
          PIN
        </ToggleGroupItem>
      </ToggleGroup>
      <div className="generator-result-card">
        <div className="generator-result-heading">
          <span>Generated on your device</span>
          <button
            className="icon-button"
            aria-label="Regenerate password"
            onClick={() => update(options)}
          >
            <RefreshCw size={18} />
          </button>
        </div>
        <div className="generated-output">
          <code>{error ? "Choose your options" : result.value}</code>
        </div>
        {error ? (
          <p role="alert" className="error">
            {error}
          </p>
        ) : (
          <div className="generator-entropy">
            <Sparkles size={13} />
            <span>{Math.floor(result.entropy)} estimated random bits</span>
          </div>
        )}
        <CopyButton
          value={result.value}
          label="Copy password"
          className="primary generator-copy"
          text="Copy password"
          disabled={!!error}
        />
      </div>
      <div className="generator-options">
        <h2>Make it yours</h2>
        {options.mode === "passphrase" ? (
          <>
            <label>
              Words <strong>{options.wordCount}</strong>
              <input
                type="range"
                min="4"
                max="16"
                value={options.wordCount}
                onChange={(e) =>
                  update({ ...options, wordCount: Number(e.target.value) })
                }
              />
            </label>
            <label>
              Separator
              <input
                maxLength={5}
                value={options.separator}
                onChange={(e) =>
                  update({ ...options, separator: e.target.value })
                }
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={options.capitalize}
                onChange={(e) =>
                  update({ ...options, capitalize: e.target.checked })
                }
              />
              Capitalize words
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={options.appendNumber}
                onChange={(e) =>
                  update({ ...options, appendNumber: e.target.checked })
                }
              />
              Append a random digit
            </label>
            <p className="muted">
              Local wordlist: {words.length} words. Use 10 or more words for
              higher entropy.
            </p>
          </>
        ) : (
          <>
            <label>
              Length <strong>{options.length}</strong>
              <input
                type="range"
                min={options.mode === "pin" ? 4 : 8}
                max={options.mode === "pin" ? 16 : 64}
                value={options.length}
                onChange={(e) =>
                  update({ ...options, length: Number(e.target.value) })
                }
              />
            </label>
            {options.mode === "password" && (
              <div className="options-grid">
                {(
                  [
                    "uppercase",
                    "lowercase",
                    "numbers",
                    "symbols",
                    "excludeAmbiguous",
                  ] as const
                ).map((key) => (
                  <label className="check" key={key}>
                    <input
                      type="checkbox"
                      checked={options[key]}
                      onChange={(e) =>
                        update({ ...options, [key]: e.target.checked })
                      }
                    />
                    {
                      {
                        uppercase: "Uppercase (A–Z)",
                        lowercase: "Lowercase (a–z)",
                        numbers: "Numbers (0–9)",
                        symbols: "Symbols (!@#)",
                        excludeAmbiguous: "Exclude ambiguous characters",
                      }[key]
                    }
                  </label>
                ))}
              </div>
            )}
          </>
        )}
        {options.mode === "password" && (
          <label>
            Additional characters
            <input
              maxLength={64}
              value={options.customCharacters}
              onChange={(e) =>
                update({ ...options, customCharacters: e.target.value })
              }
              placeholder="Optional custom characters"
            />
            <small>
              At least one character from this set will be included.
            </small>
          </label>
        )}
      </div>
      <button
        className="secondary wide generator-use"
        disabled={!!error}
        onClick={() => onUse(result.value)}
      >
        Use in new item
        <ArrowRight size={16} />
      </button>
      {onFill && (
        <FillButton
          label={`Fill new password on ${siteOrigin}`}
          className="secondary wide generator-fill"
          wide
          disabled={!!error}
          resetKey={`${result.value}:${siteOrigin}:${fillContext}`}
          onFill={() => onFill(result.value)}
        />
      )}
      <p className="footnote">
        Nothing is sent or saved. Clipboard history and other applications may
        retain copied values.
      </p>
    </section>
  );
}
