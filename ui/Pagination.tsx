import { ChevronLeft, ChevronRight } from "lucide-react";
export const PAGE_SIZE = 100;
export function pageOffset(page: number, count: number): number {
  return (
    Math.min(page, Math.max(0, Math.ceil(count / PAGE_SIZE) - 1)) * PAGE_SIZE
  );
}
export function Pagination({
  page,
  count,
  onPage,
  label = "items",
}: {
  page: number;
  count: number;
  onPage: (page: number) => void;
  label?: string;
}) {
  if (count <= PAGE_SIZE) return null;
  const offset = pageOffset(page, count),
    current = offset / PAGE_SIZE;
  return (
    <nav className="pagination" aria-label={label + " pagination"}>
      <button
        className="icon-button"
        aria-label={"Previous " + label + " page"}
        disabled={current === 0}
        onClick={() => onPage(current - 1)}
      >
        <ChevronLeft size={17} />
      </button>
      <span role="status">
        {offset + 1}–{Math.min(count, offset + PAGE_SIZE)} of {count} {label}
      </span>
      <button
        className="icon-button"
        aria-label={"Next " + label + " page"}
        disabled={offset + PAGE_SIZE >= count}
        onClick={() => onPage(current + 1)}
      >
        <ChevronRight size={17} />
      </button>
    </nav>
  );
}
