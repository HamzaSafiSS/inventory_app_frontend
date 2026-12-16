import { useState } from 'react';
import { ChevronDown, MapPin, Warehouse } from 'lucide-react';
import { Icon } from '../../components/common/Icon';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Alert } from '../../components/feedback/Alert';
import { Popover } from '../../components/overlay/Popover';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { Select } from '../../components/ui/Select';
import { cn } from '../../utils/cn';
import { useLocationScope } from './LocationContext';

export interface LocationSelectorProps {
  compact?: boolean;
}

export function LocationSelector({ compact = false }: LocationSelectorProps) {
  const {
    branches,
    warehouses,
    visibleWarehouses,
    selectedBranchId,
    selectedWarehouseId,
    selectedBranch,
    selectedWarehouse,
    companyWideLocationAccess,
    locationAccessSupported,
    hasZeroAssignedLocations,
    isLoadingLocations,
    locationError,
    setSelectedBranchId,
    setSelectedWarehouseId,
    clearLocationSelection,
    retryLocations,
  } = useLocationScope();

  const [open, setOpen] = useState(false);

  if (!locationAccessSupported) {
    return null;
  }

  let triggerSummary = 'Loading locations...';
  if (!isLoadingLocations) {
    if (hasZeroAssignedLocations) {
      triggerSummary = '0 Assigned Warehouses';
    } else if (selectedWarehouse) {
      triggerSummary = `${selectedWarehouse.warehouseName} (${selectedWarehouse.warehouseCode})`;
    } else if (selectedBranch) {
      triggerSummary = `${selectedBranch.branchName} · All WH`;
    } else if (companyWideLocationAccess) {
      triggerSummary = `All Company Locations (${warehouses.length})`;
    } else {
      triggerSummary = `Assigned: ${warehouses.length} WH`;
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align="start"
      widthClassName="w-80 max-w-[calc(100vw-2rem)]"
      trigger={
        <button
          type="button"
          aria-label="Select branch and warehouse scope"
          className={cn(
            'inline-flex items-center justify-between gap-2 rounded-pill border px-3 py-1 text-xs font-medium transition-colors',
            hasZeroAssignedLocations
              ? 'border-status-warning-border bg-status-warning-bg text-status-warning-text'
              : 'border-line-subtle bg-subtle text-ink-secondary hover:bg-surface-hover hover:text-ink',
            compact ? 'w-full' : 'min-h-[var(--control-height-sm)] max-w-[230px]'
          )}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <Icon icon={hasZeroAssignedLocations ? MapPin : Warehouse} size="xs" />
            <span className="truncate">{triggerSummary}</span>
          </span>
          <Icon icon={ChevronDown} size="xs" className="shrink-0" />
        </button>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-line-subtle pb-2">
          <span className="text-xs font-semibold text-ink">Branch &amp; Warehouse Scope</span>
          <StatusBadge
            size="sm"
            label={companyWideLocationAccess ? 'Company-Wide' : 'Assigned Scope'}
            tone={companyWideLocationAccess ? 'info' : hasZeroAssignedLocations ? 'warning' : 'success'}
          />
        </div>

        {locationError && (
          <Alert
            tone="error"
            title="Could not load locations"
            description={locationError}
            action={
              <Button size="sm" variant="outline" onClick={retryLocations}>
                Retry
              </Button>
            }
          />
        )}

        {hasZeroAssignedLocations && (
          <Alert
            tone="warning"
            title="No assigned locations"
            description="No branches or warehouses are assigned to your membership. Contact your Company Administrator."
          />
        )}

        {!hasZeroAssignedLocations && !locationError && (
          <>
            <FormField label="Branch">
              <Select
                aria-label="Filter by branch"
                value={selectedBranchId ?? ''}
                disabled={isLoadingLocations}
                onChange={(e) => setSelectedBranchId(e.target.value || null)}
                options={[
                  { value: '', label: `All Authorized Branches (${branches.length})` },
                  ...branches.map((branch) => ({
                    value: branch.id,
                    label: `${branch.branchName} (${branch.branchCode})`,
                  })),
                ]}
              />
            </FormField>

            <FormField label="Warehouse">
              <Select
                aria-label="Filter by warehouse"
                value={selectedWarehouseId ?? ''}
                disabled={isLoadingLocations}
                onChange={(e) => setSelectedWarehouseId(e.target.value || null)}
                options={[
                  {
                    value: '',
                    label: `All Visible Warehouses (${visibleWarehouses.length})`,
                  },
                  ...visibleWarehouses.map((warehouse) => ({
                    value: warehouse.id,
                    label: `${warehouse.warehouseName} (${warehouse.warehouseCode})`,
                  })),
                ]}
              />
            </FormField>

            {(selectedBranchId || selectedWarehouseId) && (
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    clearLocationSelection();
                    setOpen(false);
                  }}
                >
                  Reset Scope
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </Popover>
  );
}

