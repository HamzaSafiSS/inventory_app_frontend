import { Columns3, MoreVertical } from 'lucide-react';
import { DropdownMenu, type DropdownMenuItem } from '../overlay/DropdownMenu';
import { Popover } from '../overlay/Popover';
import { Button } from '../ui/Button';
import { Checkbox } from '../ui/Checkbox';
import { IconButton } from '../ui/IconButton';

export interface ColumnOption {
  id: string;
  label: string;
  locked?: boolean;
}

export interface ColumnVisibilityMenuProps {
  columns: ColumnOption[];
  visibleIds: string[];
  onChange: (nextIds: string[]) => void;
  onReset?: () => void;
}

export function ColumnVisibilityMenu({
  columns,
  visibleIds,
  onChange,
  onReset,
}: ColumnVisibilityMenuProps) {
  const toggle = (id: string) => {
    if (visibleIds.includes(id)) {
      onChange(visibleIds.filter((item) => item !== id));
    } else {
      onChange([...visibleIds, id]);
    }
  };

  return (
    <Popover
      trigger={
        <Button size="sm" variant="outline" leadingIcon={Columns3}>
          Columns
        </Button>
      }
      widthClassName="w-60"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between border-b border-line-subtle pb-2">
          <span className="text-xs font-semibold text-ink">Visible columns</span>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="text-xs font-medium text-brand hover:underline"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex flex-col gap-1">
          {columns.map((col) => (
            <Checkbox
              key={col.id}
              label={col.label}
              checked={visibleIds.includes(col.id)}
              disabled={col.locked}
              onChange={() => !col.locked && toggle(col.id)}
            />
          ))}
        </div>
      </div>
    </Popover>
  );
}

export interface RowActionsProps {
  primaryAction?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  };
  menuItems?: DropdownMenuItem[];
  rowLabel?: string;
}

export function RowActions({
  primaryAction,
  menuItems = [],
  rowLabel = 'Row',
}: RowActionsProps) {
  return (
    <div className="inline-flex items-center justify-end gap-1">
      {primaryAction && (
        <Button
          size="sm"
          variant="ghost"
          disabled={primaryAction.disabled}
          onClick={primaryAction.onClick}
        >
          {primaryAction.label}
        </Button>
      )}
      {menuItems.length > 0 && (
        <DropdownMenu
          ariaLabel={`${rowLabel} actions`}
          trigger={
            <IconButton
              icon={MoreVertical}
              size="sm"
              variant="ghost"
              aria-label={`More actions for ${rowLabel}`}
            />
          }
          items={menuItems}
        />
      )}
    </div>
  );
}

