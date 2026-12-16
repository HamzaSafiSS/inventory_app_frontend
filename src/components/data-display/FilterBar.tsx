import { useState, type ReactNode } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { Drawer } from '../overlay/Drawer';
import { Button } from '../ui/Button';

export interface ActiveFilterChip {
  id: string;
  label: string;
  onRemove: () => void;
}

export interface FilterBarProps {
  searchSlot?: ReactNode;
  filtersSlot?: ReactNode;
  actionsSlot?: ReactNode;
  activeChips?: ActiveFilterChip[];
  onClearAll?: () => void;
  className?: string;
}

export function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-pill border border-brand-tint-border bg-brand-tint px-2.5 py-0.5 text-xs font-medium text-brand">
      <span>{label}</span>
      <button
        type="button"
        aria-label={`Remove filter ${label}`}
        onClick={onRemove}
        className="inline-flex rounded-full p-0.5 hover:bg-brand/15"
      >
        <Icon icon={X} size="xs" className="h-3 w-3" />
      </button>
    </span>
  );
}

export function FilterBar({
  searchSlot,
  filtersSlot,
  actionsSlot,
  activeChips = [],
  onClearAll,
  className,
}: FilterBarProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  return (
    <div className={cn('mb-4 flex flex-col gap-2.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
          {searchSlot && <div className="w-full sm:w-64">{searchSlot}</div>}
          {filtersSlot && (
            <div className="hidden md:flex flex-wrap items-center gap-2.5">
              {filtersSlot}
            </div>
          )}
          {filtersSlot && (
            <Button
              variant="outline"
              leadingIcon={SlidersHorizontal}
              onClick={() => setMobileFiltersOpen(true)}
              className="md:hidden"
            >
              Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ''}
            </Button>
          )}
        </div>

        {(actionsSlot || (activeChips.length > 0 && onClearAll)) && (
          <div className="flex flex-wrap items-center gap-2">
            {activeChips.length > 0 && onClearAll && (
              <Button size="sm" variant="ghost" onClick={onClearAll}>
                Clear Filters
              </Button>
            )}
            {actionsSlot}
          </div>
        )}
      </div>

      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {activeChips.map((chip) => (
            <FilterChip key={chip.id} label={chip.label} onRemove={chip.onRemove} />
          ))}
        </div>
      )}

      {filtersSlot && (
        <Drawer
          open={mobileFiltersOpen}
          onClose={() => setMobileFiltersOpen(false)}
          title="Filters"
          size="md"
          footer={
            <>
              {onClearAll && (
                <Button
                  variant="outline"
                  onClick={() => {
                    onClearAll();
                    setMobileFiltersOpen(false);
                  }}
                >
                  Clear All
                </Button>
              )}
              <Button onClick={() => setMobileFiltersOpen(false)}>Apply</Button>
            </>
          }
        >
          <div className="flex flex-col gap-4">{filtersSlot}</div>
        </Drawer>
      )}
    </div>
  );
}

