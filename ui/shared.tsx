import { CopyButton } from "./CopyButton";
import { useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  X,
  Eye,
  EyeOff,
  KeyRound,
  FileText,
  CreditCard,
  UserRound,
  Code2,
  Wifi,
  Ticket,
  Shapes,
  type LucideIcon,
} from "lucide-react";
import type { ItemType } from "../core/schema";
export const categories: {
  type: ItemType;
  label: string;
  singular: string;
  icon: LucideIcon;
}[] = [
  { type: "login", label: "Passwords", singular: "Password", icon: KeyRound },
  {
    type: "note",
    label: "Secure notes",
    singular: "Secure note",
    icon: FileText,
  },
  { type: "card", label: "Cards", singular: "Card", icon: CreditCard },
  {
    type: "identity",
    label: "Identities",
    singular: "Identity",
    icon: UserRound,
  },
  {
    type: "developer",
    label: "Developer secrets",
    singular: "Developer secret",
    icon: Code2,
  },
  { type: "wifi", label: "Wi-Fi", singular: "Wi-Fi credential", icon: Wifi },
  {
    type: "license",
    label: "Licenses",
    singular: "Software license",
    icon: Ticket,
  },
  {
    type: "custom",
    label: "Custom secrets",
    singular: "Custom secret",
    icon: Shapes,
  },
];
export function Shield({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 108"
      className={"shield " + className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fff28a" />
          <stop offset=".45" stopColor="#ffca12" />
          <stop offset="1" stopColor="#d48a00" />
        </linearGradient>
        <linearGradient id="inside" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#ffd82a" />
          <stop offset="1" stopColor="#cd7a00" />
        </linearGradient>
      </defs>
      <path
        d="M48 3C32 14 16 18 5 20v32c0 25 18 42 43 53 25-11 43-28 43-53V20C77 17 61 12 48 3Z"
        fill="url(#gold)"
        stroke="#ffe87b"
        strokeWidth="2"
      />
      <path
        d="M48 14C34 23 21 26 15 28v24c0 20 12 33 33 43 21-10 33-23 33-43V28c-10-3-22-7-33-14Z"
        fill="url(#inside)"
      />
      <path
        d="M48 14v81c21-10 33-23 33-43V28c-10-3-22-7-33-14Z"
        fill="#a75d00"
        opacity=".16"
      />
      <path d="m25 68 19-35c2-4 6-4 8 0l19 35H59L48 47 37 68Z" fill="#fff9df" />
      <path d="m48 59 7 11-7 10-7-10Z" fill="#fff9df" />
    </svg>
  );
}
export function Modal({
  title,
  children,
  onClose,
  description,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  description?: string;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className="dialog"
          onInteractOutside={(e) => e.preventDefault()}
        >
          <div className="dialog-heading">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon-button" aria-label="Close dialog">
              <X size={19} />
            </Dialog.Close>
          </div>
          <Dialog.Description className={description ? "muted" : "sr-only"}>
            {description ?? title}
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Secret({
  value,
  label = "Password",
}: {
  value: string;
  label?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field-view">
      <span className="field-label">{label}</span>
      <div className="secret-value">
        <code>{visible ? value || "—" : value ? "••••••••••••" : "—"}</code>
        <button
          className="icon-button"
          aria-label={(visible ? "Hide " : "Show ") + label}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
        <CopyButton value={value} label={"Copy " + label} />
      </div>
    </div>
  );
}
