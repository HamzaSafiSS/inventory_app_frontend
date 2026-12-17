import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck, Plus, SlidersHorizontal } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, type DataTableColumn } from '../../components/data-display';
import { Alert, InlineNotice, useToast } from '../../components/feedback';
import { Card } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { Combobox } from '../../components/ui/Combobox';
import { FormField } from '../../components/ui/FormField';
import { NumberInput } from '../../components/ui/NumberInput';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { catalogService } from '../../services/catalogService';
import { inventoryService } from '../../services/inventoryService';
import type { StockAdjustmentView, StockCountView } from '../../types/inventory';
import { formatDateTime, formatQuantity } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function InventoryAdjustmentsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const {
    companyId,
    warehouses,
    effectiveWarehouseId,
    isZeroScopeRestricted,
    hasPermission,
  } = useActiveScope();

  const canAdjust = hasPermission(PERMISSIONS.INVENTORY_ADJUST);
  const canCount = hasPermission(PERMISSIONS.INVENTORY_COUNT);
  const canViewCost = hasPermission(PERMISSIONS.INVENTORY_COST_VIEW);

  const [tab, setTab] = useState(canAdjust ? 'adjustments' : 'counts');
  const [adjOpen, setAdjOpen] = useState(false);
  const [adjWarehouseId, setAdjWarehouseId] = useState(effectiveWarehouseId ?? '');
  const [adjVariantId, setAdjVariantId] = useState('');
  const [adjType, setAdjType] = useState('INCREASE');
  const [adjQty, setAdjQty] = useState('1');
  const [adjUnitCost, setAdjUnitCost] = useState('0');
  const [adjReasonCode, setAdjReasonCode] = useState('CYCLE_COUNT_VARIANCE');
  const [adjReasonNotes, setAdjReasonNotes] = useState('');
  const [adjError, setAdjError] = useState<string | null>(null);

  const [countOpen, setCountOpen] = useState(false);
  const [countNumber, setCountNumber] = useState('');
  const [countWarehouseId, setCountWarehouseId] = useState(effectiveWarehouseId ?? '');
  const [countNotes, setCountNotes] = useState('');

  const [activeCount, setActiveCount] = useState<StockCountView | null>(null);
  const [countedMap, setCountedMap] = useState<Record<string, string>>({});

  const variantsQuery = useQuery({
    queryKey: ['catalog', 'variants-adj', companyId],
    queryFn: () => catalogService.listVariants({ size: 200 }),
    enabled: Boolean(companyId) && hasPermission(PERMISSIONS.PRODUCT_VIEW),
  });

  const adjustmentsQuery = useQuery({
    queryKey: ['inventory', 'adjustments', companyId, effectiveWarehouseId],
    queryFn: () =>
      inventoryService.listAdjustments({
        warehouseId: effectiveWarehouseId,
        size: 30,
      }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted && hasPermission(PERMISSIONS.INVENTORY_VIEW),
  });

  const countsQuery = useQuery({
    queryKey: ['inventory', 'counts', companyId, effectiveWarehouseId],
    queryFn: () =>
      inventoryService.listStockCounts({
        warehouseId: effectiveWarehouseId,
        size: 30,
      }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted && hasPermission(PERMISSIONS.INVENTORY_VIEW),
  });

  const createAdjMutation = useMutation({
    mutationFn: inventoryService.createAdjustment,
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Stock adjustment recorded' });
      setAdjOpen(false);
      setAdjReasonNotes('');
      setAdjError(null);
      void queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) => setAdjError(normalizeApiError(err).message),
  });

  const createCountMutation = useMutation({
    mutationFn: inventoryService.createStockCount,
    onSuccess: (created) => {
      pushToast({ tone: 'success', title: 'Stock count started', message: created.countNumber });
      setCountOpen(false);
      setCountNumber('');
      setCountNotes('');
      setActiveCount(created);
      const nextMap: Record<string, string> = {};
      for (const item of created.items) {
        nextMap[item.id] = String(item.expectedQuantity);
      }
      setCountedMap(nextMap);
      void queryClient.invalidateQueries({ queryKey: ['inventory', 'counts'] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Count failed', message: normalizeApiError(err).message }),
  });

  const completeCountMutation = useMutation({
    mutationFn: ({
      id,
      items,
    }: {
      id: string;
      items: Array<{ itemId: string; countedQuantity: number }>;
    }) => inventoryService.completeStockCount(id, { applyAdjustments: true, items }),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Stock count reconciled & completed' });
      setActiveCount(null);
      void queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Reconcile failed', message: normalizeApiError(err).message }),
  });

  const adjColumns: DataTableColumn<StockAdjustmentView>[] = [
    {
      id: 'adjustedAt',
      header: 'Timestamp',
      accessor: (row) => <span className="text-xs tabular-nums">{formatDateTime(row.adjustedAt)}</span>,
    },
    {
      id: 'type',
      header: 'Type',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.adjustmentType);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
    {
      id: 'qty',
      header: 'Quantity',
      align: 'right',
      numeric: true,
      accessor: (row) => formatQuantity(row.quantity),
    },
    { id: 'reasonCode', header: 'Reason', accessor: (row) => row.reasonCode },
    ...(canViewCost
      ? [
          {
            id: 'cost',
            header: 'Total Cost',
            align: 'right' as const,
            numeric: true,
            accessor: (row: StockAdjustmentView) =>
              row.totalCost !== null ? `${row.currency ?? 'ETB'} ${formatQuantity(row.totalCost)}` : '—',
          },
        ]
      : []),
  ];

  const countColumns: DataTableColumn<StockCountView>[] = [
    { id: 'countNumber', header: 'Count #', accessor: (row) => row.countNumber },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
    {
      id: 'lines',
      header: 'Lines',
      align: 'right',
      numeric: true,
      accessor: (row) => row.items.length,
    },
    {
      id: 'action',
      header: 'Actions',
      align: 'right',
      accessor: (row) =>
        row.status !== 'COMPLETED' && canCount ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setActiveCount(row);
              const nextMap: Record<string, string> = {};
              for (const item of row.items) {
                nextMap[item.id] = String(item.countedQuantity ?? item.expectedQuantity);
              }
              setCountedMap(nextMap);
            }}
          >
            Reconcile
          </Button>
        ) : (
          '—'
        ),
    },
  ];

  const activeCountWarehouseId =
    countWarehouseId && warehouses.some((w) => w.id === countWarehouseId)
      ? countWarehouseId
      : (effectiveWarehouseId ?? warehouses[0]?.id ?? '');
  const activeAdjWarehouseId =
    adjWarehouseId && warehouses.some((w) => w.id === adjWarehouseId)
      ? adjWarehouseId
      : (effectiveWarehouseId ?? warehouses[0]?.id ?? '');

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Adjustments & Physical Counts"
        subtitle="Record auditable stock pool changes and reconcile physical warehouse counts"
        breadcrumbs={[
          { label: 'Overview', to: '/' },
          { label: 'Stock Balances', to: '/inventory/balances' },
          { label: 'Adjustments & Counts' },
        ]}
        className="mb-0"
        actions={
          <div className="flex flex-wrap gap-2">
            {canCount && (
              <Button
                variant="outline"
                leadingIcon={ClipboardCheck}
                disabled={isZeroScopeRestricted}
                onClick={() => {
                  setCountWarehouseId(effectiveWarehouseId ?? warehouses[0]?.id ?? '');
                  setCountOpen(true);
                }}
              >
                New Stock Count
              </Button>
            )}
            {canAdjust && (
              <Button
                leadingIcon={Plus}
                disabled={isZeroScopeRestricted}
                onClick={() => {
                  setAdjWarehouseId(effectiveWarehouseId ?? warehouses[0]?.id ?? '');
                  setAdjError(null);
                  setAdjOpen(true);
                }}
              >
                Record Adjustment
              </Button>
            )}
          </div>
        }
      />

      {isZeroScopeRestricted ? (
        <Alert
          tone="warning"
          title="No assigned warehouse scope"
          description="Operational adjustments and counts require an authorized warehouse assignment."
        />
      ) : (
        <Tabs
          activeId={tab}
          onChange={setTab}
          items={[
            {
              id: 'adjustments',
              label: 'Stock Adjustments',
              content: (
                <DataTable
                  data={adjustmentsQuery.data?.items ?? []}
                  columns={adjColumns}
                  getRowKey={(row) => row.id}
                  density="compact"
                  isLoading={adjustmentsQuery.isLoading}
                  emptyState={{
                    icon: SlidersHorizontal,
                    title: 'No stock adjustments recorded',
                    description: 'Authorized adjustments create immutable inventory movement ledger entries.',
                  }}
                />
              ),
            },
            {
              id: 'counts',
              label: 'Physical Counts',
              content: (
                <div className="flex flex-col gap-5">
                  <DataTable
                    data={countsQuery.data?.items ?? []}
                    columns={countColumns}
                    getRowKey={(row) => row.id}
                    isLoading={countsQuery.isLoading}
                  />
                  {activeCount && (
                    <Card>
                      <div className="flex items-center justify-between gap-3 mb-4">
                        <div>
                          <h2 className="text-base font-semibold text-ink">
                            Count Execution · {activeCount.countNumber}
                          </h2>
                          <p className="text-xs text-ink-muted">
                            Enter physical quantities below; reconciling posts variance adjustments automatically.
                          </p>
                        </div>
                        <Button
                          isLoading={completeCountMutation.isPending}
                          onClick={() =>
                            completeCountMutation.mutate({
                              id: activeCount.id,
                              items: activeCount.items.map((item) => ({
                                itemId: item.id,
                                countedQuantity: Number(countedMap[item.id] ?? item.expectedQuantity),
                              })),
                            })
                          }
                        >
                          Complete &amp; Reconcile
                        </Button>
                      </div>
                      <div className="flex flex-col gap-2">
                        {activeCount.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line-subtle p-3"
                          >
                            <div className="text-xs">
                              <span className="font-mono font-semibold text-ink">
                                {item.productVariantId}
                              </span>
                              <span className="ml-2 text-ink-muted">
                                System Expected: {formatQuantity(item.expectedQuantity)}
                              </span>
                            </div>
                            <div className="w-40">
                              <NumberInput
                                variant="stepper"
                                min={0}
                                value={countedMap[item.id] ?? String(item.expectedQuantity)}
                                onChange={(e) =>
                                  setCountedMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                                }
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal
        open={adjOpen}
        onClose={() => setAdjOpen(false)}
        isLoading={createAdjMutation.isPending}
        title="Record Stock Adjustment"
        footer={
          <>
            <Button variant="outline" disabled={createAdjMutation.isPending} onClick={() => setAdjOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="adj-form" isLoading={createAdjMutation.isPending}>
              Submit Adjustment
            </Button>
          </>
        }
      >
        <form
          id="adj-form"
          className="flex flex-col gap-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!activeAdjWarehouseId || !adjVariantId || !adjReasonCode.trim()) {
              setAdjError('Warehouse, variant, and reason code are required.');
              return;
            }
            createAdjMutation.mutate({
              warehouseId: activeAdjWarehouseId,
              productVariantId: adjVariantId,
              adjustmentType: adjType,
              quantity: Number(adjQty),
              unitCost:
                canViewCost && adjType === 'INCREASE' ? Number(adjUnitCost) || 0 : undefined,
              reasonCode: adjReasonCode.trim(),
              reasonNotes: adjReasonNotes.trim() || undefined,
            });
          }}
        >
          {adjError && <Alert tone="error" title="Adjustment error" description={adjError} />}
          <InlineNotice tone="info">
            Protected by an Idempotency-Key. Every submission creates an immutable movement &amp; audit event.
          </InlineNotice>
          <FormField label="Warehouse" required>
            <Select
              value={activeAdjWarehouseId}
              onChange={(e) => setAdjWarehouseId(e.target.value)}
              options={[
                { value: '', label: 'Select warehouse...' },
                ...warehouses.map((w) => ({
                  value: w.id,
                  label: `${w.warehouseName} (${w.warehouseCode})`,
                })),
              ]}
            />
          </FormField>
          <FormField label="Product Variant (SKU)" required>
            <Combobox
              value={adjVariantId}
              onChange={setAdjVariantId}
              placeholder="Choose SKU..."
              options={(variantsQuery.data?.items ?? []).map((v) => ({
                value: v.id,
                label: `${v.sku} — ${v.variantName}`,
              }))}
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Adjustment Type" required>
              <Select
                value={adjType}
                onChange={(e) => setAdjType(e.target.value)}
                options={[
                  { value: 'INCREASE', label: 'INCREASE' },
                  { value: 'DECREASE', label: 'DECREASE' },
                  { value: 'MARK_DAMAGED', label: 'MARK_DAMAGED' },
                  { value: 'MARK_QUARANTINED', label: 'MARK_QUARANTINED' },
                  { value: 'RESTORE_AVAILABLE', label: 'RESTORE_AVAILABLE' },
                ]}
              />
            </FormField>
            <FormField label="Quantity" required>
              <NumberInput min={0.0001} step={1} value={adjQty} onChange={(e) => setAdjQty(e.target.value)} />
            </FormField>
          </div>
          {canViewCost && adjType === 'INCREASE' && (
            <FormField label="Unit Cost (ETB)" optional>
              <NumberInput min={0} step={0.01} value={adjUnitCost} onChange={(e) => setAdjUnitCost(e.target.value)} />
            </FormField>
          )}
          <FormField label="Reason Code" required>
            <TextInput value={adjReasonCode} onChange={(e) => setAdjReasonCode(e.target.value)} />
          </FormField>
          <FormField label="Reason Notes" optional>
            <Textarea value={adjReasonNotes} onChange={(e) => setAdjReasonNotes(e.target.value)} rows={2} />
          </FormField>
        </form>
      </Modal>

      <Modal
        open={countOpen}
        onClose={() => setCountOpen(false)}
        isLoading={createCountMutation.isPending}
        title="Start Physical Stock Count"
        footer={
          <>
            <Button variant="outline" disabled={createCountMutation.isPending} onClick={() => setCountOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="start-count-form" isLoading={createCountMutation.isPending}>
              Start Count
            </Button>
          </>
        }
      >
        <form
          id="start-count-form"
          className="flex flex-col gap-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!activeCountWarehouseId || !countNumber.trim()) return;
            createCountMutation.mutate({
              warehouseId: activeCountWarehouseId,
              countNumber: countNumber.trim(),
              notes: countNotes.trim() || undefined,
            });
          }}
        >
          <FormField label="Count Number" required>
            <TextInput
              variant="code"
              placeholder="CNT-2026-001"
              value={countNumber}
              onChange={(e) => setCountNumber(e.target.value)}
            />
          </FormField>
          <FormField label="Warehouse" required>
            <Select
              value={activeCountWarehouseId}
              onChange={(e) => setCountWarehouseId(e.target.value)}
              options={[
                { value: '', label: 'Select warehouse...' },
                ...warehouses.map((w) => ({
                  value: w.id,
                  label: `${w.warehouseName} (${w.warehouseCode})`,
                })),
              ]}
            />
          </FormField>
          <FormField label="Notes" optional>
            <Textarea value={countNotes} onChange={(e) => setCountNotes(e.target.value)} rows={2} />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}

