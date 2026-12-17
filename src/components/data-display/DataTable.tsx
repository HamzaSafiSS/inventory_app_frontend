import type { ReactNode } from 'react';
import type { TableDensity } from '../../styles/tokens';
import { cn } from '../../utils/cn';
import { EmptyState, type EmptyStateProps } from '../feedback/EmptyState';
import { Skeleton } from '../feedback/Skeleton';
import { Checkbox } from '../ui/Checkbox';
import {
  BulkActionBar,
  SortHeader,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  type SortDirection,
} from './Table';

export interface OperationalCardMetric {
  label: string;
  value: ReactNode;
  numeric?: boolean;
}

export interface OperationalCardItem {
  key: string;
  title: ReactNode;
  subtitle?: ReactNode;
  status?: ReactNode;
  metrics?: OperationalCardMetric[];
  actions?: ReactNode;
  details?: ReactNode;
}

export interface OperationalCardListProps {
  items: OperationalCardItem[];
  className?: string;
}

export function OperationalCardList({ items, className }: OperationalCardListProps) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {items.map((item) => (
        <article
          key={item.key}
          className="flex flex-col gap-3 rounded-lg border border-line-subtle bg-surface p-4 shadow-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-ink break-words">{item.title}</div>
              {item.subtitle && <div className="mt-0.5 text-xs text-ink-muted break-words">{item.subtitle}</div>}
            </div>
            {item.status && <div className="shrink-0">{item.status}</div>}
          </div>

          {item.metrics && item.metrics.length > 0 && (
            <dl className="grid grid-cols-2 gap-2 m-0">
              {item.metrics.map((metric, idx) => (
                <div key={idx} className="min-w-0 rounded-sm bg-subtle px-2.5 py-2">
                  <dt className="text-[11px] font-medium text-ink-muted">{metric.label}</dt>
                  <dd
                    className={cn(
                      'mt-0.5 text-xs font-semibold text-ink m-0 break-words',
                      metric.numeric && 'tabular-nums'
                    )}
                  >
                    {metric.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {item.details && <div className="text-xs text-ink-secondary">{item.details}</div>}

          {item.actions && (
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line-subtle pt-3">
              {item.actions}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

export interface DataTableColumn<T> {
  id: string;
  header: string;
  accessor: (row: T) => ReactNode;
  align?: 'left' | 'right';
  numeric?: boolean;
  sortable?: boolean;
  pinned?: boolean;
  hideOnMobileCard?: boolean;
  widthClassName?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string;
  density?: TableDensity;
  visibleColumnIds?: string[];
  sortKey?: string;
  sortDirection?: SortDirection;
  onSortChange?: (columnId: string) => void;
  selectable?: boolean;
  selectedKeys?: string[];
  onSelectionChange?: (keys: string[]) => void;
  bulkActions?: ReactNode;
  isLoading?: boolean;
  loadingRows?: number;
  emptyState?: EmptyStateProps;
  mobileCardMapper?: (row: T) => OperationalCardItem;
  className?: string;
}

export function DataTable<T>({
  data,
  columns,
  getRowKey,
  density = 'standard',
  visibleColumnIds,
  sortKey,
  sortDirection = 'none',
  onSortChange,
  selectable = false,
  selectedKeys = [],
  onSelectionChange,
  bulkActions,
  isLoading = false,
  loadingRows = 5,
  emptyState,
  mobileCardMapper,
  className,
}: DataTableProps<T>) {
  const activeColumns = visibleColumnIds
    ? columns.filter((col) => visibleColumnIds.includes(col.id))
    : columns;

  const rowKeys = data.map(getRowKey);
  const allSelected = rowKeys.length > 0 && rowKeys.every((key) => selectedKeys.includes(key));
  const someSelected =
    rowKeys.some((key) => selectedKeys.includes(key)) && !allSelected;

  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (allSelected) {
      onSelectionChange(selectedKeys.filter((key) => !rowKeys.includes(key)));
    } else {
      const merged = Array.from(new Set([...selectedKeys, ...rowKeys]));
      onSelectionChange(merged);
    }
  };

  const toggleRow = (key: string) => {
    if (!onSelectionChange) return;
    if (selectedKeys.includes(key)) {
      onSelectionChange(selectedKeys.filter((item) => item !== key));
    } else {
      onSelectionChange([...selectedKeys, key]);
    }
  };

  if (isLoading) {
    return (
      <div className={cn('rounded-lg border border-line-subtle bg-surface shadow-xs', className)}>
        <Skeleton variant="table-row" rows={loadingRows} />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <EmptyState
        title={emptyState?.title ?? 'No records found'}
        description={emptyState?.description}
        icon={emptyState?.icon}
        action={emptyState?.action}
        tone={emptyState?.tone}
        className={className}
      />
    );
  }

  const cardItems: OperationalCardItem[] = data.map((row) => {
    if (mobileCardMapper) {
      return mobileCardMapper(row);
    }
    const primaryCol = activeColumns[0];
    const secondaryCols = activeColumns.slice(1).filter((c) => !c.hideOnMobileCard);
    return {
      key: getRowKey(row),
      title: primaryCol ? primaryCol.accessor(row) : getRowKey(row),
      metrics: secondaryCols.map((col) => ({
        label: col.header,
        value: col.accessor(row),
        numeric: col.numeric || col.align === 'right',
      })),
    };
  });

  return (
    <div className={className}>
      {selectable && bulkActions && (
        <BulkActionBar
          selectedCount={selectedKeys.length}
          onClear={() => onSelectionChange?.([])}
          actions={bulkActions}
        />
      )}

      <div className="hidden md:block">
        <TableContainer>
          <Table>
            <TableHeader>
              <tr>
                {selectable && (
                  <TableHead className="w-10">
                    <Checkbox
                      aria-label="Select all rows"
                      checked={allSelected}
                      indeterminate={someSelected}
                      onChange={toggleAll}
                    />
                  </TableHead>
                )}
                {activeColumns.map((col) => {
                  const colDirection: SortDirection =
                    sortKey === col.id ? sortDirection : 'none';
                  const ariaSort =
                    col.sortable && sortKey === col.id
                      ? colDirection === 'asc'
                        ? 'ascending'
                        : colDirection === 'desc'
                          ? 'descending'
                          : 'none'
                      : col.sortable
                        ? 'none'
                        : undefined;

                  return (
                    <TableHead
                      key={col.id}
                      align={col.align ?? (col.numeric ? 'right' : 'left')}
                      pinned={col.pinned}
                      aria-sort={ariaSort}
                      className={col.widthClassName}
                    >
                      {col.sortable && onSortChange ? (
                        <SortHeader
                          label={col.header}
                          direction={colDirection}
                          align={col.align ?? (col.numeric ? 'right' : 'left')}
                          onSort={() => onSortChange(col.id)}
                        />
                      ) : (
                        col.header
                      )}
                    </TableHead>
                  );
                })}
              </tr>
            </TableHeader>
            <TableBody>
              {data.map((row) => {
                const rowKey = getRowKey(row);
                const isSelected = selectedKeys.includes(rowKey);

                return (
                  <TableRow key={rowKey} density={density} selected={isSelected}>
                    {selectable && (
                      <TableCell density={density} className="w-10">
                        <Checkbox
                          aria-label={`Select row ${rowKey}`}
                          checked={isSelected}
                          onChange={() => toggleRow(rowKey)}
                        />
                      </TableCell>
                    )}
                    {activeColumns.map((col) => (
                      <TableCell
                        key={col.id}
                        density={density}
                        align={col.align ?? (col.numeric ? 'right' : 'left')}
                        numeric={col.numeric}
                        pinned={col.pinned}
                      >
                        {col.accessor(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </div>

      <div className="md:hidden">
        <OperationalCardList items={cardItems} />
      </div>
    </div>
  );
}

