import { useState } from "react";
import { Copy } from "lucide-react";
import type { Item } from "../core/schema";
import { developerKind } from "../core/developer";
import { Modal } from "./shared";
import { VerifyDeveloper } from "./VerifyDeveloper";
import { CopyButton } from "./CopyButton";
export function DeveloperQuickCopy({ item }: { item: Item }) {
  const [open, setOpen] = useState(false);
  const kind = developerKind(item);
  const names: readonly string[] =
    kind.value === "database"
      ? ["Connection string", "Database password"]
      : kind.fields;
  const field = item.fields.find(
    (field) => names.includes(field.name) && field.value,
  );
  return (
    <>
      <button
        type="button"
        className="icon-button"
        aria-label={`Copy secret for ${item.title}`}
        disabled={!field}
        onClick={() => setOpen(true)}
      >
        <Copy size={17} />
      </button>
      {open && field && (
        <Modal title="Copy developer secret" onClose={() => setOpen(false)}>
          <VerifyDeveloper key={item.id} id={item.id}>
            <p className="muted">
              {field.name} · {item.title}
            </p>
            <CopyButton
              value={field.value}
              label={`Copy ${field.name}`}
              text="Copy secret"
              className="primary"
            />
          </VerifyDeveloper>
        </Modal>
      )}
    </>
  );
}
