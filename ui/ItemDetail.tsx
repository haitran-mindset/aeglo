import { formatDateTime, formatCalendarDate } from "./format-date";
import { ItemTimeline } from "./ItemTimeline";
import { DAY, TRASH_DAYS } from "../core/item-lifecycle";
import { FillButton } from "./FillButton";
import { CopyButton } from "./CopyButton";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Pencil,
  Star,
  Archive,
  Trash2,
  ExternalLink,
  RotateCcw,
  CopyPlus,
  Folder,
  ShieldCheck,
  WandSparkles,
  QrCode,
} from "lucide-react";
import type { Item } from "../core/schema";
import { totp } from "../core/totp";
import { matchesOrigin, safeWebsite } from "../core/security";
import { QrExportModal } from "./QrExportModal";
import { categories, Secret } from "./shared";
export function ItemDetail({
  item,
  onEdit,
  onAction,
  onBack,
  onFill,
  dateFormat = "locale",
  siteOrigin,
  fillBusy = false,
  fillContext = 0,
  onRestored,
}: {
  item: Item;
  onRestored: () => Promise<void>;
  siteOrigin?: string;
  fillBusy?: boolean;
  fillContext?: number;
  dateFormat?: "locale" | "iso";
  onEdit: () => void;
  onAction: (
    operation:
      "favorite" | "archive" | "trash" | "restore" | "delete" | "duplicate",
  ) => void;
  onBack: () => void;
  onFill?: (kind: "login" | "otp" | "personal") => Promise<void>;
}) {
  const formatDate = (time: number) => formatDateTime(time, dateFormat);
  const [otp, setOtp] = useState<{
    code: string;
    remaining: number;
    period: number;
  } | null>(null);
  const [exportQr, setExportQr] = useState(false);
  useEffect(() => {
    let active = true;
    const update = () => {
      if (item.totp)
        void totp(item.totp)
          .then((value) => {
            if (active) setOtp(value);
          })
          .catch(() => {
            if (active) setOtp(null);
          });
    };
    update();
    const timer = setInterval(update, 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [item.totp]);
  const category = categories.find((c) => c.type === item.type)!,
    Icon = category.icon;
  return (
    <article className="item-detail">
      <div className="detail-toolbar">
        <button className="text-button back" onClick={onBack}>
          <ArrowLeft size={16} />
          Back
        </button>
        <span className="spacer" />
        <button
          className={"icon-button " + (item.favorite ? "gold" : "")}
          aria-label="Toggle favorite"
          aria-pressed={item.favorite}
          onClick={() => onAction("favorite")}
        >
          <Star size={19} fill={item.favorite ? "currentColor" : "none"} />
        </button>
        <button className="secondary small" onClick={onEdit}>
          <Pencil size={15} />
          Edit
        </button>
      </div>
      <div className="detail-identity">
        <div className="detail-hero-heading">
          <div className="item-icon large">
            <Icon size={27} />
          </div>
          <div className="detail-title-copy">
            <span className="detail-category">
              {item.type === "custom" && item.templateName
                ? item.templateName
                : category.singular}
            </span>
            <h1>{item.title}</h1>
          </div>
        </div>
        <span className="detail-private">
          <ShieldCheck size={13} /> Stored securely in your vault
        </span>
      </div>
      {item.status !== "active" && (
        <p className="info-box">
          {item.status === "trash"
            ? `In Trash. Scheduled for cleanup on ${formatCalendarDate((item.trashedAt ?? item.updatedAt) + TRASH_DAYS * DAY, dateFormat)}. Restore it before then to keep it.`
            : "This item is archived."}
        </p>
      )}
      {onFill &&
        item.status === "active" &&
        ["login", "card", "identity", "custom"].includes(item.type) && (
          <section className="detail-autofill" aria-label="Autofill">
            <div className="detail-autofill-heading">
              <span className="site-autofill-icon">
                <WandSparkles size={18} />
              </span>
              <div>
                <strong>Ready when you are</strong>
                <small title={siteOrigin}>
                  {siteOrigin ? new URL(siteOrigin).host : "Current website"}
                </small>
              </div>
            </div>
            {item.type === "login" ? (
              <FillButton
                label="Fill on current website"
                className="primary"
                wide
                resetKey={`${item.id}:${siteOrigin}:${fillContext}`}
                disabled={
                  fillBusy ||
                  (!!siteOrigin &&
                    !item.urls.some((url) => matchesOrigin(url, siteOrigin)))
                }
                onFill={() => onFill("login")}
              />
            ) : (
              <button
                className="primary"
                disabled={fillBusy}
                onClick={() => {
                  void onFill("personal");
                }}
              >
                <WandSparkles size={16} />
                Fill on current website
              </button>
            )}
            {item.type === "login" &&
              siteOrigin &&
              !item.urls.some((url) => matchesOrigin(url, siteOrigin)) && (
                <p className="footnote">
                  This login does not match the current website.
                </p>
              )}
            {item.totp && (
              <FillButton
                label="Fill authenticator code"
                className="text-button"
                wide
                resetKey={`${item.id}:otp:${siteOrigin}:${fillContext}`}
                disabled={
                  fillBusy ||
                  (!!siteOrigin &&
                    !item.urls.some((url) => matchesOrigin(url, siteOrigin)))
                }
                onFill={() => onFill("otp")}
              />
            )}
            <small>Fills the form without submitting it.</small>
          </section>
        )}
      <section className="detail-fields" aria-label="Item information">
        {item.username && (
          <div className="field-view">
            <span className="field-label">Username</span>
            <div className="secret-value">
              <span>{item.username}</span>
              <CopyButton value={item.username} label="Copy username" />
            </div>
          </div>
        )}
        {item.password && (
          <Secret key={item.id + "password"} value={item.password} />
        )}{" "}
        {item.urls.map((url) => (
          <div className="field-view" key={url}>
            <span className="field-label">Website</span>
            <div className="secret-value">
              {safeWebsite(url) ? (
                <a href={safeWebsite(url)} target="_blank" rel="noreferrer">
                  {url}
                  <ExternalLink size={13} />
                </a>
              ) : (
                <span>{url}</span>
              )}
              <CopyButton value={url} label="Copy URL" />
            </div>
          </div>
        ))}
        {otp && (
          <div className="field-view otp">
            <span className="field-label">
              Authenticator · {otp.remaining}s
            </span>
            <div className="secret-value">
              <code>
                {otp.code.slice(0, 3)} {otp.code.slice(3)}
              </code>
              <button
                type="button"
                className="icon-button"
                aria-label="Export authenticator QR"
                title="Export authenticator QR"
                onClick={() => setExportQr(true)}
              >
                <QrCode size={16} />
              </button>
              <CopyButton value={otp.code} label="Copy authenticator code" />
            </div>
            <progress
              aria-label="Authenticator code lifetime"
              value={otp.remaining}
              max={otp.period}
            />
          </div>
        )}
        {exportQr && (
          <QrExportModal
            items={[item]}
            initialIds={[item.id]}
            onClose={() => setExportQr(false)}
          />
        )}
        {item.fields.map((field, index) =>
          field.kind === "secret" ? (
            <Secret
              key={item.id + index}
              label={field.name}
              value={field.value}
            />
          ) : (
            <div className="field-view" key={index}>
              <span className="field-label">{field.name}</span>
              <div className="secret-value">
                <span>{field.value || "—"}</span>
                {field.value && (
                  <CopyButton
                    value={field.value}
                    label={"Copy " + field.name}
                  />
                )}
              </div>
            </div>
          ),
        )}
        {item.notes && (
          <div className="field-view">
            <span className="field-label">Notes</span>
            <p className="note-text">{item.notes}</p>
          </div>
        )}
      </section>
      {item.folder && (
        <div className="detail-folder">
          <Folder size={14} />
          <span>{item.folder}</span>
        </div>
      )}
      <div className="tags">
        {item.tags.map((t) => (
          <span key={t} className="pill">
            {t}
          </span>
        ))}
      </div>
      <details className="detail-metadata">
        <summary>Item activity</summary>
        <div className="item-dates">
          <p>Created {formatDate(item.createdAt)}</p>
          <p>Updated {formatDate(item.updatedAt)}</p>
          {item.lastUsedAt > 0 && (
            <p>Last used {formatDate(item.lastUsedAt)}</p>
          )}
        </div>
      </details>
      <ItemTimeline
        key={item.id}
        item={item}
        dateFormat={dateFormat}
        onRestored={onRestored}
      />
      <div className="detail-actions">
        <button className="text-button" onClick={() => onAction("duplicate")}>
          <CopyPlus size={16} />
          Duplicate
        </button>
        {item.status === "active" ? (
          <button className="text-button" onClick={() => onAction("archive")}>
            <Archive size={16} />
            Archive
          </button>
        ) : (
          <button className="text-button" onClick={() => onAction("restore")}>
            <RotateCcw size={16} />
            Restore
          </button>
        )}
        <button
          className="text-button danger"
          onClick={() => onAction(item.status === "trash" ? "delete" : "trash")}
        >
          <Trash2 size={16} />
          {item.status === "trash" ? "Delete forever" : "Move to trash"}
        </button>
      </div>
    </article>
  );
}
