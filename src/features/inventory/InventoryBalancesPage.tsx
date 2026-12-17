import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Boxes, Eye, RefreshCw } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  DataTable,
  FilterBar,
  InfoList,
  KpiCard,
  Pagination,
  SummaryStrip,
  type DataTableColumn,
} from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { LocationBadge } from '../../components/domain/LocationBadge';
import { StockQuantityIndicator } from '../../components/domain/StockQuantityIndicator';
import { Alert, InlineNotice, useToast } from '../../components/feedback';
import { Card } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { ConfirmationDialog, Drawer } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Switch } from '../../components/ui/Switch';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { catalogService } from '../../services/catalogService';
import { inventoryService } from '../../services/inventoryService';
import type {
  InventoryBalanceView,
  InventoryBatchView,
  InventorySerialItemView,
  MovementView,
  ReservationView,
} from '../../types/inventory';
import { formatDate, formatDateTime, formatQuantity } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function InventoryBalancesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const {
    companyId,
    warehouses,
    effectiveWarehouseId,
    isZeroScopeRestricted,
    hasPermission,
    hasAnyPermission,
  } = useActiveScope();

  const canViewCosting = hasPermission(PERMISSIONS.INVENTORY_COST_VIEW);
  const canAdjust = hasPermission(PERMISSIONS.INVENTORY_ADJUST);
  const canCount = hasPermission(PERMISSIONS.INVENTORY_COUNT);
  const canRelease = hasAnyPermission([
    PERMISSIONS.ORDER_CANCEL,
    PERMISSIONS.ORDER_CONFIRM,
    PERMISSIONS.INVENTORY_ADJUST,
  ]);

  const [tab, setTab] = useState('balances');
  const [warehouseFilter, setWarehouseFilter] = useState<string>(effectiveWarehouseId ?? '');
  const [stockoutOnly, setStockoutOnly] = useState(
    searchParams.get('stockoutOnly') === 'true'
  );
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [selectedBalance, setSelectedBalance] = useState<InventoryBalanceView | null>(null);
  const [releaseTarget, setReleaseTarget] = useState<ReservationView | null>(null);

  const validWarehouseFilter =
    warehouseFilter && warehouses.some((w) => w.id === warehouseFilter) ? warehouseFilter : '';
  const activeWarehouseParam = validWarehouseFilter || effectiveWarehouseId || undefined;
  const warehouseNameMap = new Map(
    warehouses.map((w) => [w.id, `${w.warehouseName} (${w.warehouseCode})`])
  );

  const variantsQuery = useQuery({
    queryKey: ['catalog', 'variants-lookup', companyId],
    queryFn: () => catalogService.listVariants({ size: 200 }),
    enabled: Boolean(companyId) && hasPermission(PERMISSIONS.PRODUCT_VIEW),
  });
  const variantMap = new Map((variantsQuery.data?.items ?? []).map((v) => [v.id, v]));

  const balancesQuery = useQuery({
    queryKey: ['inventory', 'balances', companyId, activeWarehouseParam, page, size],
    queryFn: () =>
      inventoryService.listBalances({
        warehouseId: activeWarehouseParam,
        page,
        size,
      }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted,
  });

  const movementsQuery = useQuery({
    queryKey: ['inventory', 'movements', companyId, activeWarehouseParam, page, size],
    queryFn: () =>
      inventoryService.listMovements({
        warehouseId: activeWarehouseParam,
        page,
        size,
      }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted && tab === 'movements',
  });

  const batchesQuery = useQuery({
    queryKey: ['inventory', 'batches', companyId, activeWarehouseParam, page, size],
    queryFn: () =>
      inventoryService.listBatches({
        warehouseId: activeWarehouseParam,
        page,
        size,
      }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted && tab === 'batches',
  });

  const serialsQuery = useQuery({
    queryKey: ['inventory', 'serials', companyId, activeWarehouseParam, page, size],
    queryFn: () =>
      inventoryService.listSerials({
        warehouseId: activeWarehouseParam,
        page,
        size,
      }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted && tab === 'serials',
  });

  const reservationsQuery = useQuery({
    queryKey: ['inventory', 'reservations', companyId, activeWarehouseParam, page, size],
    queryFn: () =>
      inventoryService.listReservations({
        warehouseId: activeWarehouseParam,
        page,
        size,
      }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted && tab === 'reservations',
  });

  const releaseMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      inventoryService.releaseReservation(id, reason),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Reservation released' });
      setReleaseTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['inventory', 'reservations', companyId] });
      void queryClient.invalidateQueries({ queryKey: ['inventory', 'balances', companyId] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Release failed', message: normalizeApiError(err).message }),
  });

  const expireMutation = useMutation({
    mutationFn: inventoryService.expireStaleReservations,
    onSuccess: (count) => {
      pushToast({ tone: 'success', title: `Expired ${count} stale reservations` });
      void queryClient.invalidateQueries({ queryKey: ['inventory', 'reservations', companyId] });
      void queryClient.invalidateQueries({ queryKey: ['inventory', 'balances', companyId] });
    },
  });

  const allBalances = balancesQuery.data?.items ?? [];
  const filteredBalances = stockoutOnly
    ? allBalances.filter((b) => b.availableQuantity <= 0)
    : allBalances;

  const totalZeroAvailable = allBalances.filter((b) => b.availableQuantity <= 0).length;
  const totalDamagedOrQuarantined = allBalances.reduce(
    (sum, b) => sum + b.damagedQuantity + b.quarantinedQuantity,
    0
  );
  const totalInTransit = allBalances.reduce((sum, b) => sum + b.inTransitQuantity, 0);

  const toggleStockout = (checked: boolean) => {
    setStockoutOnly(checked);
    const next = new URLSearchParams(searchParams);
    if (checked) next.set('stockoutOnly', 'true');
    else next.delete('stockoutOnly');
    setSearchParams(next, { replace: true });
  };

  const balanceColumns: DataTableColumn<InventoryBalanceView>[] = [
    {
      id: 'variant',
      header: 'SKU & Variant',
      accessor: (row) => {
        const variant = variantMap.get(row.productVariantId);
        return (
          <div className="flex flex-col gap-0.5">
            <IdentifierChip value={variant?.sku ?? row.productVariantId.slice(0, 8)} />
            <span className="text-xs text-ink-secondary">
              {variant ? `${variant.productName} · ${variant.variantName}` : row.productVariantId}
            </span>
          </div>
        );
      },
    },
    {
      id: 'warehouse',
      header: 'Warehouse',
      accessor: (row) => (
        <LocationBadge warehouseName={warehouseNameMap.get(row.warehouseId) ?? row.warehouseId} />
      ),
    },
    {
      id: 'onHand',
      header: 'On-Hand',
      align: 'right',
      numeric: true,
      accessor: (row) => formatQuantity(row.onHandQuantity),
    },
    {
      id: 'reserved',
      header: 'Reserved',
      align: 'right',
      numeric: true,
      accessor: (row) => formatQuantity(row.reservedQuantity),
    },
    {
      id: 'available',
      header: 'Available',
      align: 'right',
      numeric: true,
      accessor: (row) => (
        <span
          className={
            row.availableQuantity <= 0
              ? 'font-bold text-status-error-text tabular-nums'
              : 'font-bold text-brand tabular-nums'
          }
        >
          {formatQuantity(row.availableQuantity)}
        </span>
      ),
    },
    {
      id: 'nonAvail',
      header: 'Dmg / Qrn / Exp',
      align: 'right',
      numeric: true,
      accessor: (row) =>
        `${formatQuantity(row.damagedQuantity, 0)} / ${formatQuantity(row.quarantinedQuantity, 0)} / ${formatQuantity(row.expiredQuantity, 0)}`,
    },
    {
      id: 'inTransit',
      header: 'In-Transit',
      align: 'right',
      numeric: true,
      accessor: (row) => formatQuantity(row.inTransitQuantity),
    },
    {
      id: 'inspect',
      header: 'Details',
      align: 'right',
      accessor: (row) => (
        <Button
          size="sm"
          variant="outline"
          leadingIcon={Eye}
          onClick={() => setSelectedBalance(row)}
        >
          View
        </Button>
      ),
    },
  ];

  const movementColumns: DataTableColumn<MovementView>[] = [
    {
      id: 'occurredAt',
      header: 'Occurred At',
      accessor: (row) => <span className="text-xs tabular-nums">{formatDateTime(row.occurredAt)}</span>,
    },
    {
      id: 'type',
      header: 'Movement',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.movementType);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
    {
      id: 'qty',
      header: 'Qty',
      align: 'right',
      numeric: true,
      accessor: (row) => formatQuantity(row.quantity),
    },
    {
      id: 'onHandDelta',
      header: 'On-Hand (Before -> After)',
      align: 'right',
      numeric: true,
      accessor: (row) =>
        `${formatQuantity(row.balanceBeforeOnHand)} -> ${formatQuantity(row.balanceAfterOnHand)}`,
    },
    {
      id: 'ref',
      header: 'Reference',
      accessor: (row) => row.referenceCode ?? row.referenceType ?? '—',
    },
    ...(canViewCosting
      ? [
          {
            id: 'unitCost',
            header: 'Unit Cost',
            align: 'right' as const,
            numeric: true,
            accessor: (row: MovementView) =>
              row.unitCost !== null ? `${row.currency ?? 'ETB'} ${formatQuantity(row.unitCost)}` : '—',
          },
        ]
      : []),
  ];

  const batchColumns: DataTableColumn<InventoryBatchView>[] = [
    { id: 'batch', header: 'Batch #', accessor: (row) => <IdentifierChip value={row.batchNumber} /> },
    {
      id: 'variant',
      header: 'Variant',
      accessor: (row) => variantMap.get(row.productVariantId)?.sku ?? row.productVariantId,
    },
    {
      id: 'expiry',
      header: 'Expiry',
      accessor: (row) => (row.expiryDate ? formatDate(row.expiryDate) : '—'),
    },
    {
      id: 'available',
      header: 'Available / On-Hand',
      align: 'right',
      numeric: true,
      accessor: (row) => `${formatQuantity(row.availableQuantity)} / ${formatQuantity(row.onHandQuantity)}`,
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
  ];

  const serialColumns: DataTableColumn<InventorySerialItemView>[] = [
    { id: 'serial', header: 'Serial #', accessor: (row) => <IdentifierChip value={row.serialNumber} /> },
    {
      id: 'variant',
      header: 'Variant',
      accessor: (row) => variantMap.get(row.productVariantId)?.sku ?? row.productVariantId,
    },
    {
      id: 'warehouse',
      header: 'Warehouse',
      accessor: (row) => warehouseNameMap.get(row.warehouseId) ?? row.warehouseId,
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
  ];

  const reservationColumns: DataTableColumn<ReservationView>[] = [
    {
      id: 'ref',
      header: 'Reference',
      accessor: (row) => <IdentifierChip value={row.reservationReference} />,
    },
    { id: 'policy', header: 'Policy', accessor: (row) => row.reservationPolicy ?? 'STANDARD' },
    {
      id: 'expires',
      header: 'Expires At',
      accessor: (row) => (row.expiresAt ? formatDateTime(row.expiresAt) : 'No Auto-Expire'),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
    ...(canRelease
      ? [
          {
            id: 'actions',
            header: 'Actions',
            align: 'right' as const,
            accessor: (row: ReservationView) =>
              row.status === 'ACTIVE' ? (
                <Button size="sm" variant="outline" onClick={() => setReleaseTarget(row)}>
                  Release
                </Button>
              ) : (
                '—'
              ),
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Stock Balances & Tracking"
        subtitle="Real-time warehouse stock pools, stockouts, movements, serial/batch tracking, and reservations"
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Stock Balances' }]}
        className="mb-0"
        actions={
          <div className="flex flex-wrap gap-2">
            {canAdjust && (
              <Button variant="outline" onClick={() => navigate('/inventory/adjustments')}>
                Adjust Stock
              </Button>
            )}
            {canCount && (
              <Button variant="outline" onClick={() => navigate('/inventory/adjustments')}>
                Stock Counts
              </Button>
            )}
            {canViewCosting && (
              <Button variant="outline" onClick={() => navigate('/costing')}>
                FIFO Costing
              </Button>
            )}
          </div>
        }
      />

      {isZeroScopeRestricted ? (
        <Alert
          tone="warning"
          title="No assigned warehouse scope"
          description="You do not currently hold access to any branches or warehouses."
        />
      ) : (
        <>
          <SummaryStrip columns={4} className="mb-5">
            <KpiCard label="Balance Rows" value={balancesQuery.data?.totalElements ?? 0} />
            <KpiCard
              label="Zero-Available SKUs"
              value={totalZeroAvailable}
              active={stockoutOnly}
              onClick={() => toggleStockout(!stockoutOnly)}
              meta="Click to toggle stockout filter"
            />
            <KpiCard
              label="Damaged / Quarantined"
              value={formatQuantity(totalDamagedOrQuarantined)}
              meta="Non-available warehouse pools"
            />
            <KpiCard
              label="In-Transit Units"
              value={formatQuantity(totalInTransit)}
              meta="Stock transfers currently dispatched"
            />
          </SummaryStrip>

          <FilterBar
            filtersSlot={
              <div className="flex flex-wrap items-center gap-3">
                <Select
                  aria-label="Filter by warehouse"
                  value={validWarehouseFilter}
                  onChange={(e) => {
                    setWarehouseFilter(e.target.value);
                    setPage(0);
                  }}
                  options={[
                    { value: '', label: 'All Authorized Warehouses' },
                    ...warehouses.map((w) => ({
                      value: w.id,
                      label: `${w.warehouseName} (${w.warehouseCode})`,
                    })),
                  ]}
                />
                {tab === 'balances' && (
                  <Switch
                    label="Stockouts Only (Available == 0)"
                    checked={stockoutOnly}
                    onCheckedChange={toggleStockout}
                  />
                )}
              </div>
            }
          />

          {stockoutOnly && (
            <InlineNotice tone="info" className="mb-4">
              Showing stockout items (<code>availableQuantity &lt;= 0</code>) per Version 1.0 behavior. Configurable low-stock reorder thresholds remain deferred (GAP-07).
            </InlineNotice>
          )}

          <Tabs
            activeId={tab}
            onChange={(next) => {
              setTab(next);
              setPage(0);
            }}
            items={[
              {
                id: 'balances',
                label: 'Stock Balances',
                count: balancesQuery.data?.totalElements,
                content: (
                  <>
                    <DataTable
                      data={filteredBalances}
                      columns={balanceColumns}
                      getRowKey={(row) => row.id}
                      density="compact"
                      isLoading={balancesQuery.isLoading}
                      emptyState={{
                        icon: Boxes,
                        title: stockoutOnly ? 'No stockout SKUs' : 'No stock balances found',
                        description:
                          'Balances appear automatically once goods receipts or stock adjustments are posted.',
                      }}
                    />
                    {balancesQuery.data && balancesQuery.data.totalElements > 0 && (
                      <Pagination
                        page={balancesQuery.data.page}
                        size={balancesQuery.data.size}
                        totalElements={balancesQuery.data.totalElements}
                        totalPages={balancesQuery.data.totalPages}
                        onPageChange={setPage}
                        onSizeChange={setSize}
                      />
                    )}
                  </>
                ),
              },
              {
                id: 'movements',
                label: 'Movement Ledger',
                content: (
                  <DataTable
                    data={movementsQuery.data?.items ?? []}
                    columns={movementColumns}
                    getRowKey={(row) => row.id}
                    density="compact"
                    isLoading={movementsQuery.isLoading}
                  />
                ),
              },
              {
                id: 'batches',
                label: 'Batches & Expiry',
                content: (
                  <DataTable
                    data={batchesQuery.data?.items ?? []}
                    columns={batchColumns}
                    getRowKey={(row) => row.id}
                    density="compact"
                    isLoading={batchesQuery.isLoading}
                  />
                ),
              },
              {
                id: 'serials',
                label: 'Serial Numbers',
                content: (
                  <DataTable
                    data={serialsQuery.data?.items ?? []}
                    columns={serialColumns}
                    getRowKey={(row) => row.id}
                    density="compact"
                    isLoading={serialsQuery.isLoading}
                  />
                ),
              },
              {
                id: 'reservations',
                label: 'Reservations',
                content: (
                  <div className="flex flex-col gap-3">
                    {hasAnyPermission([PERMISSIONS.ORDER_CONFIRM, PERMISSIONS.INVENTORY_ADJUST]) && (
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          leadingIcon={RefreshCw}
                          isLoading={expireMutation.isPending}
                          onClick={() => expireMutation.mutate()}
                        >
                          Expire Stale Reservations
                        </Button>
                      </div>
                    )}
                    <DataTable
                      data={reservationsQuery.data?.items ?? []}
                      columns={reservationColumns}
                      getRowKey={(row) => row.id}
                      density="compact"
                      isLoading={reservationsQuery.isLoading}
                    />
                  </div>
                ),
              },
            ]}
          />
        </>
      )}

      <Drawer
        open={Boolean(selectedBalance)}
        onClose={() => setSelectedBalance(null)}
        title="Stock Balance Breakdown"
        size="md"
      >
        {selectedBalance && (
          <div className="flex flex-col gap-4">
            <Card>
              <StockQuantityIndicator
                onHand={selectedBalance.onHandQuantity}
                reserved={selectedBalance.reservedQuantity}
                available={selectedBalance.availableQuantity}
                damaged={selectedBalance.damagedQuantity}
                quarantined={selectedBalance.quarantinedQuantity}
                inTransit={selectedBalance.inTransitQuantity}
              />
            </Card>
            <Card>
              <InfoList
                columns={2}
                items={[
                  {
                    label: 'Warehouse',
                    value: warehouseNameMap.get(selectedBalance.warehouseId) ?? selectedBalance.warehouseId,
                  },
                  {
                    label: 'Variant',
                    value:
                      variantMap.get(selectedBalance.productVariantId)?.sku ??
                      selectedBalance.productVariantId,
                    mono: true,
                  },
                  { label: 'Expired', value: formatQuantity(selectedBalance.expiredQuantity), numeric: true },
                  {
                    label: 'Eligible On-Hand',
                    value: formatQuantity(selectedBalance.eligibleOnHandQuantity),
                    numeric: true,
                  },
                ]}
              />
            </Card>
          </div>
        )}
      </Drawer>

      <ConfirmationDialog
        open={Boolean(releaseTarget)}
        onClose={() => setReleaseTarget(null)}
        title="Release Stock Reservation"
        impactSummary={`Release active reservation ${releaseTarget?.reservationReference ?? ''} back to available stock?`}
        requireReason
        reasonLabel="Release Reason"
        confirmLabel="Release Reservation"
        variant="warning"
        isLoading={releaseMutation.isPending}
        onConfirm={async (reason) => {
          if (releaseTarget) {
            await releaseMutation.mutateAsync({
              id: releaseTarget.id,
              reason: reason ?? 'Released by inventory team',
            });
          }
        }}
      />
    </div>
  );
}
