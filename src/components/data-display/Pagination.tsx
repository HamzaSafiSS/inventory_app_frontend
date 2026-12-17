import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';

export interface PaginationProps {
  page: number; // 0-indexed page aligned with backend PagedResponse
  size: number;
  totalElements: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

export function Pagination({
  page,
  size,
  totalElements,
  totalPages,
  onPageChange,
  onSizeChange,
  pageSizeOptions = [20, 50, 100],
  className,
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const startItem = totalElements === 0 ? 0 : page * size + 1;
  const endItem = Math.min(totalElements, (page + 1) * size);
  const canPrev = page > 0;
  const canNext = page + 1 < safeTotalPages;

  const pageNumbers: number[] = [];
  const windowStart = Math.max(0, page - 2);
  const windowEnd = Math.min(safeTotalPages - 1, page + 2);
  for (let i = windowStart; i <= windowEnd; i += 1) {
    pageNumbers.push(i);
  }

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        'mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
        <span className="tabular-nums">
          Showing {startItem}–{endItem} of {totalElements} items
        </span>
        {onSizeChange && (
          <label className="inline-flex items-center gap-1.5">
            <span>Rows</span>
            <select
              aria-label="Rows per page"
              value={size}
              onChange={(event) => onSizeChange(Number(event.target.value))}
              className="min-h-[var(--touch-target-min)] md:min-h-0 md:h-8 rounded-sm border border-line-control bg-surface px-2 text-xs text-ink focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="hidden md:flex items-center gap-1">
        <IconButton
          icon={ChevronLeft}
          size="sm"
          variant="outline"
          aria-label="Previous page"
          disabled={!canPrev}
          onClick={() => onPageChange(page - 1)}
        />
        {pageNumbers.map((pageIndex) => {
          const isCurrent = pageIndex === page;
          return (
            <button
              key={pageIndex}
              type="button"
              aria-label={`Page ${pageIndex + 1}`}
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => onPageChange(pageIndex)}
              className={cn(
                'h-[var(--control-height-sm)] min-w-[var(--control-height-sm)] rounded-sm border px-2 text-xs font-semibold tabular-nums transition-colors',
                isCurrent
                  ? 'border-brand bg-brand text-ink-inverse'
                  : 'border-line-subtle bg-surface text-ink-secondary hover:bg-surface-hover hover:text-ink'
              )}
            >
              {pageIndex + 1}
            </button>
          );
        })}
        <IconButton
          icon={ChevronRight}
          size="sm"
          variant="outline"
          aria-label="Next page"
          disabled={!canNext}
          onClick={() => onPageChange(page + 1)}
        />
      </div>

      <div className="flex md:hidden items-center justify-between gap-2">
        <Button
          variant="outline"
          disabled={!canPrev}
          onClick={() => onPageChange(page - 1)}
        >
          Prev
        </Button>
        <span className="text-xs font-medium text-ink-secondary tabular-nums">
          Page {page + 1} of {safeTotalPages}
        </span>
        <Button
          variant="outline"
          disabled={!canNext}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}

