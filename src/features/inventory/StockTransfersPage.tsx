import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Plus, Truck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, Pagination, type DataTableColumn } from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { Alert, InlineNotice, useToast, WorkflowStepper } from '../../components/feedback';
import { Card } from '../../components/layout';
import { ConfirmationDialog, Drawer, Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { Combobox } from '../../components/ui/Combobox';
import { FormField } from '../../components/ui/FormField';
import { NumberInput } from '../../components/ui/NumberInput';
import { Select } from '../../components/ui/Select';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { catalogService } from '../../services/catalogService';
import { inventoryService } from '../../services/inventoryService';
import type { StockTransferView } from '../../types/inventory';
import { formatQuantity } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function StockTransfersPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const {
    companyId,
    warehouses,
    companyWideLocationAccess,
    visibleWarehouses,
    effectiveWarehouseId,
    isZeroScopeRestricted,
    hasPermission,
  } = useActiveScope();
  const allowedWarehouseIds = visibleWarehouses.map((w) => w.id);

  const canCreate = hasPermission(PERMISSIONS.STOCK_TRANSFER_CREATE);
  const canDispatch = hasPermission(PERMISSIONS.STOCK_TRANSFER_DISPATCH);
  const canReceive = hasPermission(PERMISSIONS.STOCK_TRANSFER_RECEIVE);
  const canViewCost = hasPermission(PERMISSIONS.INVENTORY_COST_VIEW);

  const [page, setPage] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [transferNumber, setTransferNumber] = useState('');
  const [sourceWarehouseId, setSourceWarehouseId] = useState(effectiveWarehouseId ?? '');
  const [destWarehouseId, setDestWarehouseId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [qty, setQty] = useState('1');
  const [formError, setFormError] = useState<string | null>(null);

  const [detailTransfer, setDetailTransfer] = useState<StockTransferView | null>(null);
  const [confirmDispatch, setConfirmDispatch] = useState<StockTransferView | null>(null);

  const canAccessWarehouse = (warehouseId: string) =>
    companyWideLocationAccess || allowedWarehouseIds.includes(warehouseId);

  const warehouseNameMap = new Map(
    warehouses.map((w) => [w.id, `${w.warehouseName} (${w.warehouseCode})`])
  );

  const variantsQuery = useQuery({
    queryKey: ['catalog', 'variants-xfer', companyId],
    queryFn: () => catalogService.listVariants({ size: 200 }),
    enabled: Boolean(companyId) && hasPermission(PERMISSIONS.PRODUCT_VIEW),
  });

  const transfersQuery = useQuery({
    queryKey: ['inventory', 'transfers', companyId, effectiveWarehouseId, page],
    queryFn: async () => {
      const response = await inventoryService.listTransfers({
        page,
        size: 20,
      });
      if (!effectiveWarehouseId) return response;
      const items = response.items.filter(
        (t) =>
          t.sourceWarehouseId === effectiveWarehouseId ||
          t.destinationWarehouseId === effectiveWarehouseId
      );
      return {
        ...response,
        items,
      };
    },
    enabled: Boolean(companyId) && !isZeroScopeRestricted && hasPermission(PERMISSIONS.INVENTORY_VIEW),
  });

  const createMutation = useMutation({
    mutationFn: inventoryService.createTransfer,
    onSuccess: (created) => {
      pushToast({ tone: 'success', title: 'Transfer drafted', message: created.transferNumber });
      setCreateOpen(false);
      setTransferNumber('');
      setFormError(null);
      setDetailTransfer(created);
      void queryClient.invalidateQueries({ queryKey: ['inventory', 'transfers'] });
    },
    onError: (err) => setFormError(normalizeApiError(err).message),
  });

  const dispatchMutation = useMutation({
    mutationFn: inventoryService.dispatchTransfer,
    onSuccess: (updated) => {
      pushToast({ tone: 'success', title: 'Transfer dispatched', message: updated.transferNumber });
      setConfirmDispatch(null);
      setDetailTransfer(updated);
      void queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Dispatch failed', message: normalizeApiError(err).message }),
  });

  const receiveMutation = useMutation({
    mutationFn: (transfer: StockTransferView) =>
      inventoryService.receiveTransfer(transfer.id, {
        items: transfer.items.map((item) => ({
          transferItemId: item.id,
          receivedQuantity: item.remainingInTransitQuantity,
          damagedQuantity: 0,
          lostQuantity: 0,
        })),
      }),
    onSuccess: (updated) => {
      pushToast({ tone: 'success', title: 'Transfer received', message: updated.transferNumber });
      setDetailTransfer(updated);
      void queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Receive failed', message: normalizeApiError(err).message }),
  });

  const columns: DataTableColumn<StockTransferView>[] = [
    {
      id: 'transferNumber',
      header: 'Transfer #',
      accessor: (row) => <IdentifierChip value={row.transferNumber} />,
    },
    {
      id: 'route',
      header: 'Source -> Destination',
      accessor: (row) =>
        `${warehouseNameMap.get(row.sourceWarehouseId) ?? row.sourceWarehouseId} -> ${warehouseNameMap.get(row.destinationWarehouseId) ?? row.destinationWarehouseId}`,
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
    {
      id: 'itemsCount',
      header: 'Lines',
      align: 'right',
      numeric: true,
      accessor: (row) => row.items.length,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      accessor: (row) => (
        <Button size="sm" variant="outline" leadingIcon={Eye} onClick={() => setDetailTransfer(row)}>
          Inspect
        </Button>
      ),
    },
  ];

  const getSteps = (status: string) => [
    { id: 'DRAFT', label: 'Draft', status: (status === 'DRAFT' ? 'current' : 'completed') as 'current' | 'completed' | 'upcoming' },
    {
      id: 'IN_TRANSIT',
      label: 'In Transit',
      status: (
        status === 'IN_TRANSIT' || status === 'PARTIALLY_RECEIVED'
          ? 'current'
          : status === 'RECEIVED' || status === 'RECEIVED_WITH_DISCREPANCY'
            ? 'completed'
            : 'upcoming'
      ) as 'current' | 'completed' | 'upcoming',
    },
    {
      id: 'RECEIVED',
      label: 'Received',
      status: (
        status === 'RECEIVED' || status === 'RECEIVED_WITH_DISCREPANCY' ? 'completed' : 'upcoming'
      ) as 'completed' | 'upcoming',
    },
  ];

  const activeSourceWarehouseId =
    sourceWarehouseId && visibleWarehouses.some((w) => w.id === sourceWarehouseId)
      ? sourceWarehouseId
      : (effectiveWarehouseId ?? visibleWarehouses[0]?.id ?? '');
  const activeDestWarehouseId =
    destWarehouseId && warehouses.some((w) => w.id === destWarehouseId) ? destWarehouseId : '';

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Stock Transfers"
        subtitle="Inter-warehouse transfers preserving original FIFO cost-layer lineage and batch/serial tracking"
        breadcrumbs={[
          { label: 'Overview', to: '/' },
          { label: 'Stock Balances', to: '/inventory/balances' },
          { label: 'Stock Transfers' },
        ]}
        className="mb-0"
        actions={
          canCreate ? (
            <Button
              leadingIcon={Plus}
              disabled={isZeroScopeRestricted}
              onClick={() => {
                setSourceWarehouseId(effectiveWarehouseId ?? warehouses[0]?.id ?? '');
                setFormError(null);
                setCreateOpen(true);
              }}
            >
              New Transfer
            </Button>
          ) : undefined
        }
      />

      {isZeroScopeRestricted ? (
        <Alert
          tone="warning"
          title="No assigned warehouse scope"
          description="Stock transfers require access to a source or destination warehouse."
        />
      ) : (
        <>
          <DataTable
            data={transfersQuery.data?.items ?? []}
            columns={columns}
            getRowKey={(row) => row.id}
            isLoading={transfersQuery.isLoading}
            emptyState={{
              icon: Truck,
              title: 'No stock transfers found',
              description: 'Draft transfers between two warehouses in the active company.',
            }}
          />
          {transfersQuery.data && transfersQuery.data.totalElements > 0 && (
            <Pagination
              page={transfersQuery.data.page}
              size={transfersQuery.data.size}
              totalElements={transfersQuery.data.totalElements}
              totalPages={transfersQuery.data.totalPages}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        isLoading={createMutation.isPending}
        title="Create Stock Transfer"
        footer={
          <>
            <Button variant="outline" disabled={createMutation.isPending} onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="transfer-form" isLoading={createMutation.isPending}>
              Create Draft Transfer
            </Button>
          </>
        }
      >
        <form
          id="transfer-form"
          className="flex flex-col gap-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!transferNumber.trim() || !activeSourceWarehouseId || !activeDestWarehouseId || !variantId) {
              setFormError('All transfer fields are required.');
              return;
            }
            if (activeSourceWarehouseId === activeDestWarehouseId) {
              setFormError('Source warehouse and destination warehouse must be different.');
              return;
            }
            createMutation.mutate({
              transferNumber: transferNumber.trim(),
              sourceWarehouseId: activeSourceWarehouseId,
              destinationWarehouseId: activeDestWarehouseId,
              items: [{ productVariantId: variantId, quantity: Number(qty) || 1 }],
            });
          }}
        >
          {formError && <Alert tone="error" title="Validation failed" description={formError} />}
          <FormField label="Transfer Number" required>
            <TextInput
              variant="code"
              placeholder="TRF-2026-001"
              value={transferNumber}
              onChange={(e) => setTransferNumber(e.target.value)}
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Source Warehouse" required>
              <Select
                value={activeSourceWarehouseId}
                onChange={(e) => setSourceWarehouseId(e.target.value)}
                options={[
                  { value: '', label: 'Select source...' },
                  ...visibleWarehouses.map((w) => ({ value: w.id, label: w.warehouseName })),
                ]}
              />
            </FormField>
            <FormField label="Destination Warehouse" required>
              <Select
                value={activeDestWarehouseId}
                onChange={(e) => setDestWarehouseId(e.target.value)}
                options={[
                  { value: '', label: 'Select destination...' },
                  ...warehouses.map((w) => ({ value: w.id, label: w.warehouseName })),
                ]}
              />
            </FormField>
          </div>
          <FormField label="Product Variant" required>
            <Combobox
              value={variantId}
              onChange={setVariantId}
              options={(variantsQuery.data?.items ?? []).map((v) => ({
                value: v.id,
                label: `${v.sku} — ${v.variantName}`,
              }))}
            />
          </FormField>
          <FormField label="Quantity" required>
            <NumberInput min={0.0001} value={qty} onChange={(e) => setQty(e.target.value)} />
          </FormField>
        </form>
      </Modal>

      <Drawer
        open={Boolean(detailTransfer)}
        onClose={() => setDetailTransfer(null)}
        title={`Transfer · ${detailTransfer?.transferNumber ?? ''}`}
        size="lg"
        footer={
          detailTransfer && (
            <div className="flex flex-wrap gap-2">
              {detailTransfer.status === 'DRAFT' &&
                canDispatch &&
                canAccessWarehouse(detailTransfer.sourceWarehouseId) && (
                  <Button onClick={() => setConfirmDispatch(detailTransfer)}>
                    Dispatch Transfer
                  </Button>
                )}
              {(detailTransfer.status === 'IN_TRANSIT' ||
                detailTransfer.status === 'PARTIALLY_RECEIVED') &&
                canReceive &&
                canAccessWarehouse(detailTransfer.destinationWarehouseId) && (
                  <Button
                    isLoading={receiveMutation.isPending}
                    onClick={() => receiveMutation.mutate(detailTransfer)}
                  >
                    Receive In-Transit Items
                  </Button>
                )}
            </div>
          )
        }
      >
        {detailTransfer && (
          <div className="flex flex-col gap-4">
            <WorkflowStepper steps={getSteps(detailTransfer.status)} />
            <InlineNotice tone="info">
              Inter-warehouse transfers preserve original FIFO cost-layer lineage across destination pools.
            </InlineNotice>
            {detailTransfer.items.map((item) => (
              <Card key={item.id}>
                <p className="font-mono text-xs font-semibold text-ink">{item.productVariantId}</p>
                <p className="mt-1 text-xs text-ink-secondary tabular-nums">
                  Requested: {formatQuantity(item.requestedQuantity)} · Dispatched:{' '}
                  {formatQuantity(item.dispatchedQuantity)} · Received:{' '}
                  {formatQuantity(item.receivedQuantity)} · In Transit:{' '}
                  {formatQuantity(item.remainingInTransitQuantity)}
                </p>
                {canViewCost && item.costSlices.length > 0 && (
                  <p className="mt-1 font-mono text-[11px] text-ink-muted">
                    Cost slices preserved: {item.costSlices.length}
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </Drawer>

      <ConfirmationDialog
        open={Boolean(confirmDispatch)}
        onClose={() => setConfirmDispatch(null)}
        title="Dispatch Stock Transfer"
        impactSummary={`Dispatching ${confirmDispatch?.transferNumber ?? ''} places source warehouse inventory into in-transit stock.`}
        confirmLabel="Confirm Dispatch"
        isLoading={dispatchMutation.isPending}
        onConfirm={async () => {
          if (confirmDispatch) {
            await dispatchMutation.mutateAsync(confirmDispatch.id);
          }
        }}
      />
    </div>
  );
}
