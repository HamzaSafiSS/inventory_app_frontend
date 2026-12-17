import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Minus,
  PackageCheck,
  Plus,
  Truck,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { Icon } from '../../components/common/Icon';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  DataTable,
  FilterBar,
  KpiCard,
  Pagination,
  SummaryStrip,
  type DataTableColumn,
} from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import {
  Alert,
  EmptyState,
  WorkflowStepper,
  useToast,
  type WorkflowStep,
} from '../../components/feedback';
import { Card } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { ConfirmationDialog, Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { FormField, FormLabel } from '../../components/ui/FormField';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { fulfillmentService } from '../../services/fulfillmentService';
import type { FulfillmentView, PickingTaskItemView } from '../../types/operations';
import { formatDate, formatDateTime, formatQuantity } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

interface PickDraft {
  pickedQuantity: string;
  shortageQuantity: string;
  pickedBatchNumber: string;
  pickedSerialsText: string;
  binLocation: string;
  discrepancyReason: string;
}

const FULFILLMENT_STAGE_ORDER = [
  'PENDING',
  'PICKING',
  'PICKED',
  'PACKING',
  'PACKED',
  'READY_FOR_DISPATCH',
  'DISPATCHED',
];

function buildFulfillmentSteps(status: string): WorkflowStep[] {
  if (status === 'FAILED' || status === 'CANCELLED') {
    return [
      { id: 'pick', label: 'Pick', status: 'completed' },
      { id: 'pack', label: 'Pack', status: 'completed' },
      { id: 'ready', label: 'Ready', status: 'failed' },
      { id: 'dispatch', label: status === 'CANCELLED' ? 'Cancelled' : 'Failed', status: 'failed' },
    ];
  }
  const idx = FULFILLMENT_STAGE_ORDER.indexOf(status);
  const currentIdx = idx >= 0 ? idx : 0;
  return [
    {
      id: 'pick',
      label: 'Pick',
      status: currentIdx >= 2 ? 'completed' : 'current',
    },
    {
      id: 'pack',
      label: 'Pack',
      status: currentIdx >= 4 ? 'completed' : currentIdx >= 2 ? 'current' : 'upcoming',
    },
    {
      id: 'ready',
      label: 'Ready for Dispatch',
      status: currentIdx >= 5 ? 'completed' : currentIdx === 4 ? 'current' : 'upcoming',
    },
    {
      id: 'dispatch',
      label: 'Dispatched',
      status: currentIdx >= 6 ? 'completed' : currentIdx === 5 ? 'current' : 'upcoming',
    },
  ];
}

function defaultPickDraft(item: PickingTaskItemView): PickDraft {
  return {
    pickedQuantity: String(item.pickedQuantity > 0 ? item.pickedQuantity : item.requestedQuantity),
    shortageQuantity: String(item.shortageQuantity || 0),
    pickedBatchNumber: item.pickedBatchNumber ?? '',
    pickedSerialsText: item.pickedSerials?.join(', ') ?? '',
    binLocation: item.binLocation ?? '',
    discrepancyReason: item.discrepancyReason ?? '',
  };
}

export function FulfillmentsPage() {
  const navigate = useNavigate();
  const { fulfillmentId } = useParams();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const {
    companyId: activeCompanyId,
    effectiveWarehouseId,
    visibleWarehouses,
    isZeroScopeRestricted,
    hasPermission,
    hasAnyPermission,
  } = useActiveScope();

  const activeWarehouse = useMemo(
    () => visibleWarehouses.find((w) => w.id === effectiveWarehouseId),
    [visibleWarehouses, effectiveWarehouseId]
  );

  const canView = hasAnyPermission([PERMISSIONS.FULFILLMENT_MANAGE, PERMISSIONS.ORDER_VIEW]);
  const canPick = hasPermission(PERMISSIONS.FULFILLMENT_MANAGE);
  const canPack = hasPermission(PERMISSIONS.FULFILLMENT_MANAGE);
  const canDispatch = hasPermission(PERMISSIONS.FULFILLMENT_MANAGE);
  const canManage = hasPermission(PERMISSIONS.FULFILLMENT_MANAGE);
  const hasWarehouseAccess = !isZeroScopeRestricted;

  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [detailTab, setDetailTab] = useState('picking');
  const [pickDrafts, setPickDrafts] = useState<Record<string, PickDraft>>({});
  const [pickNotes, setPickNotes] = useState('');

  const [packModalOpen, setPackModalOpen] = useState(false);
  const [packageReference, setPackageReference] = useState('');
  const [packageDescription, setPackageDescription] = useState('');
  const [packageWeight, setPackageWeight] = useState('');
  const [weightUnit, setWeightUnit] = useState('kg');
  const [packNotes, setPackNotes] = useState('');
  const [packedQtyMap, setPackedQtyMap] = useState<Record<string, string>>({});

  const [dispatchDialogOpen, setDispatchDialogOpen] = useState(false);
  const [dispatchNumber, setDispatchNumber] = useState('');
  const [carrierReference, setCarrierReference] = useState('');
  const [dispatchNotes, setDispatchNotes] = useState('');

  const [failDialogOpen, setFailDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);

  const listQuery = useQuery({
    queryKey: ['fulfillments', 'list', activeCompanyId, effectiveWarehouseId, statusFilter, page, size],
    queryFn: () =>
      fulfillmentService.listFulfillments({
        warehouseId: effectiveWarehouseId,
        status: statusFilter || undefined,
        page,
        size,
      }),
    enabled: Boolean(activeCompanyId) && canView && hasWarehouseAccess && !fulfillmentId,
  });

  const detailQuery = useQuery({
    queryKey: ['fulfillments', 'detail', activeCompanyId, fulfillmentId],
    queryFn: () => fulfillmentService.getFulfillment(fulfillmentId!),
    enabled: Boolean(activeCompanyId) && Boolean(fulfillmentId) && canView,
  });

  const startPickMutation = useMutation({
    mutationFn: (id: string) => fulfillmentService.startPicking(id),
    onSuccess: () => {
      pushToast({ title: 'Picking started', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['fulfillments'] });
    },
    onError: (err) => {
      pushToast({ title: 'Cannot start picking', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const completePickMutation = useMutation({
    mutationFn: ({ id, items }: { id: string; items: PickingTaskItemView[] }) =>
      fulfillmentService.completePicking(id, {
        notes: pickNotes.trim() || undefined,
        items: items.map((item) => {
          const draft = pickDrafts[item.id] ?? defaultPickDraft(item);
          const serials = draft.pickedSerialsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          return {
            pickingTaskItemId: item.id,
            orderItemId: item.orderItemId,
            pickedQuantity: Number(draft.pickedQuantity),
            shortageQuantity: Number(draft.shortageQuantity) || undefined,
            pickedBatchNumber: draft.pickedBatchNumber.trim() || undefined,
            pickedSerials: serials.length > 0 ? serials : undefined,
            binLocation: draft.binLocation.trim() || undefined,
            discrepancyReason: draft.discrepancyReason.trim() || undefined,
          };
        }),
      }),
    onSuccess: () => {
      pushToast({
        title: 'Picking completed',
        message: 'Stock remains reserved until Dispatch.',
        tone: 'success',
      });
      void queryClient.invalidateQueries({ queryKey: ['fulfillments'] });
    },
    onError: (err) => {
      pushToast({ title: 'Cannot complete picking', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const packMutation = useMutation({
    mutationFn: ({ id, items }: { id: string; items: PickingTaskItemView[] }) =>
      fulfillmentService.packFulfillment(id, {
        packageReference: packageReference.trim() || undefined,
        packageDescription: packageDescription.trim() || undefined,
        packageWeight: packageWeight.trim() ? Number(packageWeight) : undefined,
        weightUnit: weightUnit.trim() || undefined,
        completed: true,
        discrepancyNotes: packNotes.trim() || undefined,
        items: items.map((item) => ({
          pickingTaskItemId: item.id,
          packedQuantity: Number(packedQtyMap[item.id] ?? (item.pickedQuantity || item.requestedQuantity)),
        })),
      }),
    onSuccess: () => {
      setPackModalOpen(false);
      pushToast({
        title: 'Packing recorded',
        message: 'Ready for staging and dispatch.',
        tone: 'success',
      });
      void queryClient.invalidateQueries({ queryKey: ['fulfillments'] });
    },
    onError: (err) => {
      pushToast({ title: 'Packing failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const prepareDispatchMutation = useMutation({
    mutationFn: (id: string) => fulfillmentService.prepareDispatch(id),
    onSuccess: () => {
      pushToast({ title: 'Staged for dispatch', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['fulfillments'] });
    },
    onError: (err) => {
      pushToast({ title: 'Cannot stage for dispatch', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const dispatchMutation = useMutation({
    mutationFn: (id: string) =>
      fulfillmentService.dispatchFulfillment(id, {
        dispatchNumber: dispatchNumber.trim() || undefined,
        carrierReference: carrierReference.trim() || undefined,
        notes: dispatchNotes.trim() || undefined,
      }),
    onSuccess: () => {
      setDispatchDialogOpen(false);
      pushToast({
        title: 'Fulfillment dispatched',
        message: 'Inventory balances and FIFO cost layers were deducted at dispatch.',
        tone: 'success',
      });
      void queryClient.invalidateQueries({ queryKey: ['fulfillments'] });
      void queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) => {
      pushToast({ title: 'Dispatch failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const failMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      fulfillmentService.failFulfillment(id, reason),
    onSuccess: () => {
      setFailDialogOpen(false);
      pushToast({ title: 'Fulfillment marked failed', tone: 'warning' });
      void queryClient.invalidateQueries({ queryKey: ['fulfillments'] });
    },
    onError: (err) => {
      pushToast({ title: 'Action failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      fulfillmentService.cancelFulfillment(id, reason),
    onSuccess: () => {
      setCancelDialogOpen(false);
      pushToast({ title: 'Fulfillment cancelled', tone: 'warning' });
      void queryClient.invalidateQueries({ queryKey: ['fulfillments'] });
    },
    onError: (err) => {
      pushToast({ title: 'Cancellation failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const items = useMemo(() => listQuery.data?.items ?? [], [listQuery.data?.items]);
  const totalElements = listQuery.data?.totalElements ?? 0;
  const totalPages = Math.max(1, listQuery.data?.totalPages ?? 1);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (row) =>
        row.fulfillmentNumber.toLowerCase().includes(q) ||
        row.orderNumber.toLowerCase().includes(q) ||
        row.warehouseCode.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const statusMetrics = useMemo(() => {
    const pendingPick = items.filter((i) => i.status === 'PENDING' || i.status === 'PICKING').length;
    const readyToPack = items.filter((i) => i.status === 'PICKED' || i.status === 'PACKING').length;
    const readyDispatch = items.filter((i) => i.status === 'PACKED' || i.status === 'READY_FOR_DISPATCH').length;
    const dispatched = items.filter((i) => i.status === 'DISPATCHED').length;
    return [
      { id: 'pick', label: 'Picking Queue', value: formatQuantity(pendingPick) },
      { id: 'pack', label: 'Ready to Pack', value: formatQuantity(readyToPack) },
      { id: 'dispatchQueue', label: 'Dispatch Queue', value: formatQuantity(readyDispatch) },
      { id: 'dispatched', label: 'Dispatched', value: formatQuantity(dispatched) },
    ];
  }, [items]);

  const adjustPickQty = (item: PickingTaskItemView, delta: number) => {
    setPickDrafts((prev) => {
      const current = prev[item.id] ?? defaultPickDraft(item);
      const nextVal = Math.max(0, Number(current.pickedQuantity || 0) + delta);
      return {
        ...prev,
        [item.id]: { ...current, pickedQuantity: String(nextVal) },
      };
    });
  };

  const listColumns: DataTableColumn<FulfillmentView>[] = [
    {
      id: 'fulfillmentNumber',
      header: 'Fulfillment',
      accessor: (row) => (
        <div className="flex flex-col">
          <Link
            to={`/fulfillments/${row.id}`}
            className="font-mono text-xs font-semibold text-brand hover:underline"
          >
            {row.fulfillmentNumber}
          </Link>
          <span className="text-xs text-ink-muted">Order {row.orderNumber}</span>
        </div>
      ),
    },
    {
      id: 'warehouse',
      header: 'Warehouse',
      accessor: (row) => (
        <span>
          <span className="font-mono text-xs">{row.warehouseCode}</span> · {row.warehouseName}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} />;
      },
    },
    {
      id: 'createdAt',
      header: 'Created',
      accessor: (row) => <span className="text-xs text-ink-muted">{formatDate(row.createdAt)}</span>,
    },
    {
      id: 'dispatchedAt',
      header: 'Dispatched',
      accessor: (row) => (
        <span className="text-xs text-ink-muted">
          {row.dispatchedAt ? formatDateTime(row.dispatchedAt) : 'Pending dispatch'}
        </span>
      ),
    },
  ];

  if (!hasWarehouseAccess) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Fulfillments"
          subtitle="Picking, packing, and warehouse dispatch."
          breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Fulfillments' }]}
          className="mb-0"
        />
        <Alert
          tone="warning"
          title="Warehouse scope required"
          description="You do not currently have assigned warehouse scope for fulfillment operations."
        />
      </div>
    );
  }

  if (fulfillmentId) {
    const detail = detailQuery.data;
    const fulfillment = detail?.fulfillment;
    const status = fulfillment?.status ?? '';
    const statusMeta = getStatusBadgeMeta(status);
    const canTransitionToPickStart = canPick && status === 'PENDING';
    const canTransitionToPickComplete = canPick && (status === 'PICKING' || status === 'PENDING');
    const canTransitionToPack = canPack && (status === 'PICKED' || status === 'PACKING');
    const canStageDispatch = (canPack || canDispatch) && status === 'PACKED';
    const canExecuteDispatch = canDispatch && (status === 'PACKED' || status === 'READY_FOR_DISPATCH');
    const canTerminate = canManage && status !== 'DISPATCHED' && status !== 'CANCELLED' && status !== 'FAILED';
    const isBusy =
      startPickMutation.isPending ||
      completePickMutation.isPending ||
      packMutation.isPending ||
      prepareDispatchMutation.isPending ||
      dispatchMutation.isPending ||
      failMutation.isPending ||
      cancelMutation.isPending;

    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          title={fulfillment ? `Fulfillment ${fulfillment.fulfillmentNumber}` : 'Fulfillment Detail'}
          subtitle={
            fulfillment
              ? `Order ${fulfillment.orderNumber} · ${fulfillment.warehouseCode} (${fulfillment.warehouseName})`
              : 'Loading fulfillment execution...'
          }
          breadcrumbs={[
            { label: 'Overview', to: '/' },
            { label: 'Fulfillments', to: '/fulfillments' },
            { label: fulfillment?.fulfillmentNumber ?? 'Detail' },
          ]}
          className="mb-0"
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => navigate('/fulfillments')}>
                Back to Queue
              </Button>
              {canTransitionToPickStart && fulfillment && (
                <Button
                  variant="secondary"
                  isLoading={isBusy}
                  onClick={() => startPickMutation.mutate(fulfillment.id)}
                >
                  Start Picking
                </Button>
              )}
              {canTransitionToPack && (
                <Button leadingIcon={PackageCheck} onClick={() => setPackModalOpen(true)}>
                  Pack Fulfillment
                </Button>
              )}
              {canStageDispatch && fulfillment && (
                <Button
                  variant="secondary"
                  isLoading={isBusy}
                  onClick={() => prepareDispatchMutation.mutate(fulfillment.id)}
                >
                  Mark Ready for Dispatch
                </Button>
              )}
              {canExecuteDispatch && (
                <Button leadingIcon={Truck} onClick={() => setDispatchDialogOpen(true)}>
                  Dispatch Now
                </Button>
              )}
              {canTerminate && (
                <>
                  <Button
                    variant="outline"
                    leadingIcon={AlertTriangle}
                    onClick={() => setFailDialogOpen(true)}
                  >
                    Mark Failed
                  </Button>
                  <Button
                    variant="destructive"
                    leadingIcon={XCircle}
                    onClick={() => setCancelDialogOpen(true)}
                  >
                    Cancel
                  </Button>
                </>
              )}
            </div>
          }
        />

        {detailQuery.isError && (
          <Alert
            tone="error"
            title="Could not load fulfillment"
            description={normalizeApiError(detailQuery.error).message}
          />
        )}

        {detailQuery.isLoading ? (
          <Card>
            <p className="m-0 text-sm text-ink-muted">Loading fulfillment tasks...</p>
          </Card>
        ) : (
          detail &&
          fulfillment && (
            <div className="flex flex-col gap-6">
              <Alert
                tone={status === 'DISPATCHED' ? 'success' : 'info'}
                title={
                  status === 'DISPATCHED'
                    ? 'Stock and FIFO cost layers deducted at dispatch'
                    : 'Stock stays reserved until Dispatch'
                }
                description={
                  status === 'DISPATCHED'
                    ? 'On-hand inventory and FIFO layers were decremented when dispatch was confirmed.'
                    : 'Picking and packing confirm physical fulfillment progress without deducting on-hand stock. Deduction happens strictly at Dispatch.'
                }
              />

              <Card className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <IdentifierChip value={fulfillment.fulfillmentNumber} />
                    <Link to={`/orders/${fulfillment.salesOrderId}`}>
                      <IdentifierChip label="Order" value={fulfillment.orderNumber} />
                    </Link>
                  </div>
                  <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
                </div>
                <WorkflowStepper steps={buildFulfillmentSteps(status)} />
              </Card>

              <Tabs
                activeId={detailTab}
                onChange={setDetailTab}
                items={[
                  {
                    id: 'picking',
                    label: `Picking Lines (${detail.pickingTask?.items.length ?? 0})`,
                    content: (
                      <div className="flex flex-col gap-4">
                        {detail.pickingTask?.items.map((item) => {
                          const draft = pickDrafts[item.id] ?? defaultPickDraft(item);
                          return (
                            <Card key={item.id} className="flex flex-col gap-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle pb-2">
                                <div>
                                  <p className="m-0 font-mono text-xs font-semibold text-ink">
                                    {item.skuSnapshot}
                                  </p>
                                  <p className="m-0 text-xs text-ink-muted">
                                    Requested: {formatQuantity(item.requestedQuantity)} · Picked:{' '}
                                    {formatQuantity(item.pickedQuantity)} · Packed:{' '}
                                    {formatQuantity(item.packedQuantity)} · Dispatched:{' '}
                                    {formatQuantity(item.dispatchedQuantity)}
                                  </p>
                                </div>
                                <StatusBadge
                                  label={getStatusBadgeMeta(item.pickingStatus).label}
                                  tone={getStatusBadgeMeta(item.pickingStatus).tone}
                                />
                              </div>

                              <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                                <div className="flex flex-col gap-1.5">
                                  <FormLabel htmlFor={`pick-qty-${item.id}`}>Picked Qty</FormLabel>
                                  <div className="flex items-center gap-1.5">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="min-h-11 min-w-11"
                                      aria-label={`Decrease picked quantity for ${item.skuSnapshot}`}
                                      disabled={!canTransitionToPickComplete}
                                      onClick={() => adjustPickQty(item, -1)}
                                    >
                                      <Icon icon={Minus} size="sm" />
                                    </Button>
                                    <TextInput
                                      id={`pick-qty-${item.id}`}
                                      type="number"
                                      min="0"
                                      step="any"
                                      disabled={!canTransitionToPickComplete}
                                      value={draft.pickedQuantity}
                                      onChange={(e) =>
                                        setPickDrafts((prev) => ({
                                          ...prev,
                                          [item.id]: { ...draft, pickedQuantity: e.target.value },
                                        }))
                                      }
                                    />
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="min-h-11 min-w-11"
                                      aria-label={`Increase picked quantity for ${item.skuSnapshot}`}
                                      disabled={!canTransitionToPickComplete}
                                      onClick={() => adjustPickQty(item, 1)}
                                    >
                                      <Icon icon={Plus} size="sm" />
                                    </Button>
                                  </div>
                                </div>
                                <FormField label="Bin Location" htmlFor={`pick-bin-${item.id}`}>
                                  <TextInput
                                    id={`pick-bin-${item.id}`}
                                    disabled={!canTransitionToPickComplete}
                                    value={draft.binLocation}
                                    placeholder="e.g. A1-04"
                                    onChange={(e) =>
                                      setPickDrafts((prev) => ({
                                        ...prev,
                                        [item.id]: { ...draft, binLocation: e.target.value },
                                      }))
                                    }
                                  />
                                </FormField>
                                <FormField label="Batch Number" htmlFor={`pick-batch-${item.id}`}>
                                  <TextInput
                                    id={`pick-batch-${item.id}`}
                                    disabled={!canTransitionToPickComplete}
                                    value={draft.pickedBatchNumber}
                                    placeholder="Optional batch"
                                    onChange={(e) =>
                                      setPickDrafts((prev) => ({
                                        ...prev,
                                        [item.id]: { ...draft, pickedBatchNumber: e.target.value },
                                      }))
                                    }
                                  />
                                </FormField>
                                <FormField label="Serials (comma-separated)" htmlFor={`pick-serials-${item.id}`}>
                                  <TextInput
                                    id={`pick-serials-${item.id}`}
                                    disabled={!canTransitionToPickComplete}
                                    value={draft.pickedSerialsText}
                                    placeholder="SN-001, SN-002"
                                    onChange={(e) =>
                                      setPickDrafts((prev) => ({
                                        ...prev,
                                        [item.id]: { ...draft, pickedSerialsText: e.target.value },
                                      }))
                                    }
                                  />
                                </FormField>
                              </div>
                            </Card>
                          );
                        })}

                        {canTransitionToPickComplete && detail.pickingTask && (
                          <Card className="flex flex-col gap-3">
                            <FormField label="Picking Notes" htmlFor="picking-notes">
                              <Textarea
                                id="picking-notes"
                                rows={2}
                                value={pickNotes}
                                placeholder="Optional aisle or substitution notes..."
                                onChange={(e) => setPickNotes(e.target.value)}
                              />
                            </FormField>
                            <div className="flex justify-end">
                              <Button
                                leadingIcon={CheckCircle2}
                                isLoading={completePickMutation.isPending}
                                onClick={() =>
                                  completePickMutation.mutate({
                                    id: fulfillment.id,
                                    items: detail.pickingTask?.items ?? [],
                                  })
                                }
                              >
                                Complete Picking
                              </Button>
                            </div>
                          </Card>
                        )}
                      </div>
                    ),
                  },
                  {
                    id: 'packing',
                    label: `Packing & Dispatch (${detail.packingRecords.length})`,
                    content: (
                      <div className="flex flex-col gap-4">
                        {detail.packingRecords.length === 0 ? (
                          <EmptyState
                            title="No packing records yet"
                            description="Complete picking first, then record package dimensions and references."
                          />
                        ) : (
                          detail.packingRecords.map((pack) => (
                            <Card key={pack.id} className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="m-0 text-sm font-medium text-ink">
                                  {pack.packageReference ?? 'Standard Package'}
                                </p>
                                <p className="m-0 text-xs text-ink-muted">
                                  {pack.packageDescription ?? 'No description'} ·{' '}
                                  {pack.packageWeight != null
                                    ? `${pack.packageWeight} ${pack.weightUnit ?? 'kg'}`
                                    : 'Weight not recorded'}{' '}
                                  · {formatDateTime(pack.packedAt)}
                                </p>
                              </div>
                              <StatusBadge
                                label={getStatusBadgeMeta(pack.packingStatus).label}
                                tone={getStatusBadgeMeta(pack.packingStatus).tone}
                              />
                            </Card>
                          ))
                        )}
                        {detail.dispatchRecord && (
                          <Card className="border-status-success-solid/40">
                            <p className="m-0 text-sm font-semibold text-ink">
                              Dispatch Record: {detail.dispatchRecord.dispatchNumber}
                            </p>
                            <p className="m-0 mt-1 text-xs text-ink-muted">
                              Total dispatched: {formatQuantity(detail.dispatchRecord.totalDispatchedQuantity)} ·{' '}
                              Carrier: {detail.dispatchRecord.carrierReference ?? 'Internal fleet'} ·{' '}
                              {formatDateTime(detail.dispatchRecord.dispatchedAt)}
                            </p>
                          </Card>
                        )}
                      </div>
                    ),
                  },
                  {
                    id: 'history',
                    label: `Status History (${detail.statusHistory.length})`,
                    content: (
                      <Card>
                        <ul className="m-0 flex list-none flex-col gap-2 p-0">
                          {detail.statusHistory.map((h) => (
                            <li
                              key={h.id}
                              className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle pb-2 text-xs last:border-b-0"
                            >
                              <span>
                                {h.fromStatus ? `${h.fromStatus} → ` : ''}
                                <strong>{h.toStatus}</strong>
                                {h.reason ? ` (${h.reason})` : ''}
                              </span>
                              <span className="text-ink-muted">{formatDateTime(h.occurredAt)}</span>
                            </li>
                          ))}
                        </ul>
                      </Card>
                    ),
                  },
                ]}
              />
            </div>
          )
        )}

        <Modal
          open={packModalOpen}
          onClose={() => setPackModalOpen(false)}
          isLoading={packMutation.isPending}
          title="Pack Fulfillment"
          description="Confirm packed quantities per picked line."
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={packMutation.isPending} onClick={() => setPackModalOpen(false)}>
                Cancel
              </Button>
              <Button
                isLoading={packMutation.isPending}
                onClick={() => {
                  if (detail?.fulfillment) {
                    packMutation.mutate({
                      id: detail.fulfillment.id,
                      items: detail.pickingTask?.items ?? [],
                    });
                  }
                }}
              >
                Save Packing
              </Button>
            </div>
          }
        >
          <div className="flex flex-col gap-3">
            <FormField label="Package Reference" htmlFor="pack-ref">
              <TextInput
                id="pack-ref"
                value={packageReference}
                placeholder="PKG-BOX-01"
                onChange={(e) => setPackageReference(e.target.value)}
              />
            </FormField>
            <FormField label="Package Description" htmlFor="pack-desc">
              <TextInput
                id="pack-desc"
                value={packageDescription}
                placeholder="Sealed carton with fragile labels"
                onChange={(e) => setPackageDescription(e.target.value)}
              />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Weight" htmlFor="pack-weight">
                <TextInput
                  id="pack-weight"
                  type="number"
                  step="any"
                  value={packageWeight}
                  onChange={(e) => setPackageWeight(e.target.value)}
                />
              </FormField>
              <FormField label="Unit" htmlFor="pack-unit">
                <TextInput
                  id="pack-unit"
                  value={weightUnit}
                  onChange={(e) => setWeightUnit(e.target.value)}
                />
              </FormField>
            </div>
            {detail?.pickingTask?.items.map((item) => (
              <FormField key={item.id} label={`Packed Qty — ${item.skuSnapshot}`} htmlFor={`pack-qty-${item.id}`}>
                <TextInput
                  id={`pack-qty-${item.id}`}
                  type="number"
                  min="0"
                  step="any"
                  value={packedQtyMap[item.id] ?? String(item.pickedQuantity || item.requestedQuantity)}
                  onChange={(e) => setPackedQtyMap((prev) => ({ ...prev, [item.id]: e.target.value }))}
                />
              </FormField>
            ))}
            <FormField label="Discrepancy / Packing Notes" htmlFor="pack-notes">
              <Textarea id="pack-notes" rows={2} value={packNotes} onChange={(e) => setPackNotes(e.target.value)} />
            </FormField>
          </div>
        </Modal>

        <ConfirmationDialog
          open={dispatchDialogOpen}
          onClose={() => setDispatchDialogOpen(false)}
          onConfirm={async () => {
            if (detail?.fulfillment) {
              await dispatchMutation.mutateAsync(detail.fulfillment.id);
            }
          }}
          variant="warning"
          isLoading={dispatchMutation.isPending}
          title="Confirm Dispatch & Deduct Stock"
          impactSummary="Dispatching deducts on-hand warehouse quantities and consumes FIFO cost layers. Sales order items become locked against pre-dispatch cancellation."
          confirmLabel="Dispatch Fulfillment"
          extraContent={
            <div className="flex flex-col gap-2">
              <FormField label="Dispatch Number (optional)" htmlFor="dispatch-number">
                <TextInput
                  id="dispatch-number"
                  value={dispatchNumber}
                  placeholder="Auto-generated if blank"
                  onChange={(e) => setDispatchNumber(e.target.value)}
                />
              </FormField>
              <FormField label="Carrier Reference" htmlFor="carrier-ref">
                <TextInput
                  id="carrier-ref"
                  value={carrierReference}
                  placeholder="Waybill / internal fleet reference"
                  onChange={(e) => setCarrierReference(e.target.value)}
                />
              </FormField>
              <FormField label="Dispatch Notes" htmlFor="dispatch-notes">
                <Textarea
                  id="dispatch-notes"
                  rows={2}
                  value={dispatchNotes}
                  onChange={(e) => setDispatchNotes(e.target.value)}
                />
              </FormField>
            </div>
          }
        />

        <ConfirmationDialog
          open={failDialogOpen}
          onClose={() => setFailDialogOpen(false)}
          onConfirm={async (reason) => {
            if (detail?.fulfillment && reason) {
              await failMutation.mutateAsync({ id: detail.fulfillment.id, reason });
            }
          }}
          variant="destructive"
          requireReason
          reasonLabel="Failure Reason"
          isLoading={failMutation.isPending}
          title="Mark Fulfillment Failed"
          impactSummary="Fulfillment will halt and require operational review."
          confirmLabel="Mark Failed"
        />

        <ConfirmationDialog
          open={cancelDialogOpen}
          onClose={() => setCancelDialogOpen(false)}
          onConfirm={async (reason) => {
            if (detail?.fulfillment && reason) {
              await cancelMutation.mutateAsync({ id: detail.fulfillment.id, reason });
            }
          }}
          variant="destructive"
          requireReason
          reasonLabel="Cancellation Reason"
          isLoading={cancelMutation.isPending}
          title="Cancel Fulfillment"
          impactSummary="Cancels this pre-dispatch fulfillment task."
          confirmLabel="Cancel Fulfillment"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Warehouse Fulfillment"
        subtitle={
          activeWarehouse
            ? `Fulfillment queue for ${activeWarehouse.warehouseCode} — ${activeWarehouse.warehouseName}.`
            : 'Company-wide picking, packing, and dispatch queue.'
        }
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Fulfillments' }]}
        className="mb-0"
        actions={
          <Button variant="outline" onClick={() => void listQuery.refetch()}>
            Refresh Queue
          </Button>
        }
      />

      <SummaryStrip columns={4}>
        {statusMetrics.map((m) => (
          <KpiCard key={m.id} label={m.label} value={m.value} />
        ))}
      </SummaryStrip>

      <FilterBar
        searchSlot={
          <SearchInput
            value={searchQuery}
            placeholder="Search fulfillment #, order #, warehouse..."
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        }
        filtersSlot={
          <Select
            aria-label="Filter fulfillment status"
            value={statusFilter}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'PENDING', label: 'Pending' },
              { value: 'PICKING', label: 'Picking' },
              { value: 'PICKED', label: 'Picked' },
              { value: 'PACKING', label: 'Packing' },
              { value: 'PACKED', label: 'Packed' },
              { value: 'READY_FOR_DISPATCH', label: 'Ready for Dispatch' },
              { value: 'DISPATCHED', label: 'Dispatched' },
              { value: 'FAILED', label: 'Failed' },
              { value: 'CANCELLED', label: 'Cancelled' },
            ]}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
          />
        }
        onClearAll={() => {
          setStatusFilter('');
          setSearchQuery('');
          setPage(0);
        }}
      />

      {listQuery.isError && (
        <Alert
          tone="error"
          title="Could not load fulfillments"
          description={normalizeApiError(listQuery.error).message}
        />
      )}

      <DataTable
        columns={listColumns}
        data={filteredItems}
        getRowKey={(row) => row.id}
        isLoading={listQuery.isLoading}
        emptyState={{
          title: 'No fulfillments in queue',
          description: 'Create a fulfillment from a confirmed Sales Order to begin picking.',
        }}
      />

      <Pagination
        page={page}
        size={size}
        totalElements={totalElements}
        totalPages={totalPages}
        onPageChange={setPage}
        onSizeChange={(next) => {
          setSize(next);
          setPage(0);
        }}
      />
    </div>
  );
}
