import type { HTMLAttributes, ReactNode, TableHTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { TableDensity } from '../../styles/tokens';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export function TableContainer({
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'w-full overflow-x-auto rounded-lg border border-line-subtle bg-surface shadow-xs',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function Table({
  className,
  ...rest
}: TableHTMLAttributes<HTMLTableElement>) {
  return <table className={cn('w-full border-collapse text-left', className)} {...rest} />;
}

export function TableHeader({
  className,
  ...rest
}: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn('sticky top-0 z-[var(--z-sticky)] bg-subtle border-b border-line-subtle', className)}
      {...rest}
    />
  );
}

export function TableBody({
  className,
  ...rest
}: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('divide-y divide-line-subtle bg-surface', className)} {...rest} />;
}

export interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  density?: TableDensity;
  selected?: boolean;
}

export function TableRow({
  density = 'standard',
  selected = false,
  className,
  ...rest
}: TableRowProps) {
  return (
    <tr
      data-density={density}
      className={cn(
        'transition-colors hover:bg-surface-hover',
        density === 'compact'
          ? 'h-[var(--table-row-compact)]'
          : 'h-[var(--table-row-standard)]',
        selected && 'bg-brand-tint/60 hover:bg-brand-tint/80',
        className
      )}
      {...rest}
    />
  );
}

export interface TableHeadProps extends ThHTMLAttributes<HTMLTableCellElement> {
  align?: 'left' | 'right';
  pinned?: boolean;
}

export function TableHead({
  align = 'left',
  pinned = false,
  className,
  children,
  ...rest
}: TableHeadProps) {
  return (
    <th
      scope="col"
      className={cn(
        'text-table-header px-3 py-2.5 whitespace-nowrap select-none',
        align === 'right' && 'text-right',
        pinned && 'sticky left-0 z-[calc(var(--z-sticky)+1)] bg-subtle',
        className
      )}
      {...rest}
    >
      {children}
    </th>
  );
}

export interface TableCellProps extends TdHTMLAttributes<HTMLTableCellElement> {
  align?: 'left' | 'right';
  numeric?: boolean;
  density?: TableDensity;
  pinned?: boolean;
}

export function TableCell({
  align = 'left',
  numeric = false,
  density = 'standard',
  pinned = false,
  className,
  children,
  ...rest
}: TableCellProps) {
  return (
    <td
      className={cn(
        'px-3 text-ink align-middle',
        density === 'compact' ? 'py-1.5 text-[13px]' : 'py-2.5 text-sm',
        (align === 'right' || numeric) && 'text-right tabular-nums',
        pinned && 'sticky left-0 z-[1] bg-inherit',
        className
      )}
      {...rest}
    >
      {children}
    </td>
  );
}

export type SortDirection = 'asc' | 'desc' | 'none';

export interface SortHeaderProps {
  label: string;
  direction?: SortDirection;
  onSort?: () => void;
  align?: 'left' | 'right';
  className?: string;
}

export function SortHeader({
  label,
  direction = 'none',
  onSort,
  align = 'left',
  className,
}: SortHeaderProps) {
  const icon =
    direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown;

  return (
    <button
      type="button"
      onClick={onSort}
      className={cn(
        'inline-flex items-center gap-1.5 font-semibold text-ink-secondary hover:text-ink',
        align === 'right' && 'flex-row-reverse',
        className
      )}
    >
      <span>{label}</span>
      <Icon
        icon={icon}
        size="xs"
        className={cn(direction !== 'none' ? 'text-brand' : 'text-ink-muted')}
      />
    </button>
  );
}

export interface SortSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  className?: string;
}

export function SortSelect({ value, onChange, options, className }: SortSelectProps) {
  return (
    <label className={cn('inline-flex items-center gap-2 text-xs font-medium text-ink-secondary', className)}>
      <span>Sort by</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[var(--touch-target-min)] md:min-h-0 md:h-9 rounded-sm border border-line-control bg-surface px-2.5 text-xs text-ink focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export interface BulkActionBarProps {
  selectedCount: number;
  onClear: () => void;
  actions: ReactNode;
  className?: string;
}

export function BulkActionBar({
  selectedCount,
  onClear,
  actions,
  className,
}: BulkActionBarProps) {
  if (selectedCount <= 0) return null;

  return (
    <div
      role="region"
      aria-live="polite"
      aria-label="Bulk actions"
      className={cn(
        'mb-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-brand-tint-border bg-brand-tint px-4 py-2.5',
        className
      )}
    >
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold text-brand tabular-nums">
          {selectedCount} selected
        </span>
        <button
          type="button"
          onClick={onClear}
          className="text-xs font-medium text-ink-secondary underline hover:text-ink"
        >
          Clear
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    </div>
  );
}

