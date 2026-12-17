import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Plus, UserCheck, XCircle } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  DataTable,
  FilterBar,
  KpiCard,
  Pagination,
  SummaryStrip,
  type DataTableColumn,
  type TimelineEntry,
} from '../../components/data-display';
import { ShipmentStatusTimeline } from '../../components/domain/ShipmentStatusTimeline';
import { Alert, EmptyState, useToast } from '../../components/feedback';
import { Card } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { ConfirmationDialog, Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { FileUpload } from '../../components/ui/FileUpload';
import { FormField } from '../../components/ui/FormField';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { deliveryService } from '../../services/deliveryService';
import { fulfillmentService } from '../../services/fulfillmentService';
import type { DeliveryView, FulfillmentView } from '../../types/operations';
import { formatDateTime, formatQuantity } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

const DELIVERY_STAGE_MAP: Record<string, number> = {
  PENDING: 0,
  ASSIGNED: 1,
  READY_FOR_DELIVERY: 2,
  IN_TRANSIT: 3,
  OUT_FOR_DELIVERY: 4,
  DELIVERED: 5,
};

export function DeliveriesPage() {
  const navigate = useNavigate();
  const { deliveryId } = useParams();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const {
    companyId: activeCompanyId,
    effectiveWarehouseId,
    hasPermission,
    hasAnyPermission,
  } = useActiveScope();

  const canView = hasAnyPermission([
    PERMISSIONS.DELIVERY_VIEW,
    PERMISSIONS.DELIVERY_MANAGE,
    PERMISSIONS.DELIVERY_ASSIGNED_UPDATE,
  ]);
  const canManage = hasPermission(PERMISSIONS.DELIVERY_MANAGE);
  const canUpdateStatus = hasAnyPermission([
    PERMISSIONS.DELIVERY_MANAGE,
    PERMISSIONS.DELIVERY_ASSIGNED_UPDATE,
  ]);
  const canComplete = hasAnyPermission([
    PERMISSIONS.DELIVERY_MANAGE,
    PERMISSIONS.DELIVERY_ASSIGNED_UPDATE,
  ]);

  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [detailTab, setDetailTab] = useState('overview');

  const [createOpen, setCreateOpen] = useState(false);
  const [dispatchedFulfillments, setDispatchedFulfillments] = useState<FulfillmentView[]>([]);
  const [createFulfillmentId, setCreateFulfillmentId] = useState('');
  const [createTrackingNumber, setCreateTrackingNumber] = useState('');
  const [createAddress, setCreateAddress] = useState('');
  const [createNotes, setCreateNotes] = useState('');

  const [assignOpen, setAssignOpen] = useState(false);
  const [assigneeMembershipId, setAssigneeMembershipId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');

  const [attemptOpen, setAttemptOpen] = useState(false);
  const [attemptStatus, setAttemptStatus] = useState('CUSTOMER_UNAVAILABLE');
  const [attemptReason, setAttemptReason] = useState('');
  const [attemptNotes, setAttemptNotes] = useState('');
  const [attemptMarkFailed, setAttemptMarkFailed] = useState(false);

  const [podOpen, setPodOpen] = useState(false);
  const [receivedByName, setReceivedByName] = useState('');
  const [signatureReference, setSignatureReference] = useState('');
  const [photoReference, setPhotoReference] = useState('');
  const [podNotes, setPodNotes] = useState('');

  const [failOpen, setFailOpen] = useState(false);

  const listQuery = useQuery({
    queryKey: ['deliveries', 'list', activeCompanyId, effectiveWarehouseId, statusFilter, page, size],
    queryFn: () =>
      deliveryService.listDeliveries({
        warehouseId: effectiveWarehouseId,
        status: statusFilter || undefined,
        page,
        size,
      }),
    enabled: Boolean(activeCompanyId) && canView && !deliveryId,
  });

  const detailQuery = useQuery({
    queryKey: ['deliveries', 'detail', activeCompanyId, deliveryId],
    queryFn: () => deliveryService.getDelivery(deliveryId!),
    enabled: Boolean(activeCompanyId) && Boolean(deliveryId) && canView,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      deliveryService.createDelivery({
        fulfillmentId: createFulfillmentId.trim(),
        trackingNumber: createTrackingNumber.trim() || undefined,
        deliveryAddressSnapshot: createAddress.trim() || undefined,
        notes: createNotes.trim() || undefined,
      }),
    onSuccess: (created) => {
      setCreateOpen(false);
      pushToast({ title: 'Delivery created', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['deliveries'] });
      navigate(`/deliveries/${created.delivery.id}`);
    },
    onError: (err) => {
      pushToast({ title: 'Cannot create delivery', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const assignMutation = useMutation({
    mutationFn: (id: string) =>
      deliveryService.assignDelivery(id, {
        deliveryPersonnelMembershipId: assigneeMembershipId.trim(),
        notes: assignNotes.trim() || undefined,
      }),
    onSuccess: () => {
      setAssignOpen(false);
      pushToast({ title: 'Driver assigned', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['deliveries'] });
    },
    onError: (err) => {
      pushToast({ title: 'Assignment failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const transitionMutation = useMutation({
    mutationFn: ({ id, targetStatus }: { id: string; targetStatus: string }) =>
      deliveryService.startDelivery(id, { targetStatus }),
    onSuccess: (_, vars) => {
      pushToast({
        title: `Delivery marked ${vars.targetStatus.replaceAll('_', ' ').toLowerCase()}`,
        tone: 'success',
      });
      void queryClient.invalidateQueries({ queryKey: ['deliveries'] });
    },
    onError: (err) => {
      pushToast({ title: 'Status update failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const attemptMutation = useMutation({
    mutationFn: (id: string) =>
      deliveryService.recordAttempt(id, {
        attemptStatus: attemptMarkFailed ? 'FAILED' : attemptStatus,
        failureReason: attemptReason.trim(),
        notes: attemptNotes.trim() || undefined,
        markAsFailed: attemptMarkFailed,
      }),
    onSuccess: () => {
      setAttemptOpen(false);
      setAttemptReason('');
      setAttemptNotes('');
      pushToast({
        title: 'Delivery attempt logged',
        message: 'Order status remains intact; failed delivery attempts never cancel or return orders automatically.',
        tone: 'warning',
      });
      void queryClient.invalidateQueries({ queryKey: ['deliveries'] });
    },
    onError: (err) => {
      pushToast({ title: 'Unable to log attempt', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const podMutation = useMutation({
    mutationFn: (id: string) =>
      deliveryService.completeDelivery(id, {
        receivedByName: receivedByName.trim(),
        signatureReference: signatureReference.trim() || undefined,
        photoReference: photoReference.trim() || undefined,
        confirmationNotes: podNotes.trim() || undefined,
      }),
    onSuccess: () => {
      setPodOpen(false);
      pushToast({ title: 'Proof of delivery confirmed', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['deliveries'] });
    },
    onError: (err) => {
      pushToast({ title: 'POD submission failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const failMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      deliveryService.failDelivery(id, {
        failureReason: reason,
        returnedToSender: false,
      }),
    onSuccess: () => {
      setFailOpen(false);
      pushToast({
        title: 'Delivery marked failed',
        message: 'Sales order is not auto-cancelled. Coordinate redelivery or internal return separately.',
        tone: 'warning',
      });
      void queryClient.invalidateQueries({ queryKey: ['deliveries'] });
    },
    onError: (err) => {
      pushToast({ title: 'Fail action error', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const openCreateModal = async () => {
    setCreateOpen(true);
    if (!hasAnyPermission([PERMISSIONS.FULFILLMENT_MANAGE, PERMISSIONS.ORDER_VIEW])) return;
    try {
      const result = await fulfillmentService.listFulfillments({
        warehouseId: effectiveWarehouseId,
        status: 'DISPATCHED',
        size: 50,
      });
      setDispatchedFulfillments(result.items);
      if (result.items[0]) {
        setCreateFulfillmentId(result.items[0].id);
      }
    } catch {
      // Fall back to manual fulfillment UUID entry if needed.
    }
  };

  const deliveries = useMemo(() => listQuery.data?.items ?? [], [listQuery.data?.items]);
  const totalElements = listQuery.data?.totalElements ?? 0;
  const totalPages = Math.max(1, listQuery.data?.totalPages ?? 1);

  const filteredDeliveries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return deliveries;
    return deliveries.filter(
      (row) =>
        row.deliveryNumber.toLowerCase().includes(q) ||
        row.orderNumber.toLowerCase().includes(q) ||
        row.customerNameSnapshot.toLowerCase().includes(q) ||
        (row.trackingNumber ?? '').toLowerCase().includes(q)
    );
  }, [deliveries, searchQuery]);

  const metrics = useMemo(() => {
    const activeTransit = deliveries.filter((d) =>
      ['ASSIGNED', 'READY_FOR_DELIVERY', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'].includes(d.deliveryStatus)
    ).length;
    const delivered = deliveries.filter((d) => d.deliveryStatus === 'DELIVERED').length;
    const failed = deliveries.filter(
      (d) => d.deliveryStatus === 'FAILED' || d.deliveryStatus === 'RETURNED_TO_SENDER'
    ).length;
    return [
      { id: 'loaded', label: 'Total Loaded', value: formatQuantity(deliveries.length) },
      { id: 'transit', label: 'In Active Transit', value: formatQuantity(activeTransit) },
      { id: 'delivered', label: 'Delivered', value: formatQuantity(delivered) },
      { id: 'failed', label: 'Failed / RTS', value: formatQuantity(failed) },
    ];
  }, [deliveries]);

  const columns: DataTableColumn<DeliveryView>[] = [
    {
      id: 'deliveryNumber',
      header: 'Delivery #',
      accessor: (row) => (
        <div className="flex flex-col">
          <Link
            to={`/deliveries/${row.id}`}
            className="font-mono text-xs font-semibold text-brand hover:underline"
          >
            {row.deliveryNumber}
          </Link>
          <span className="text-xs text-ink-muted">Order {row.orderNumber}</span>
        </div>
      ),
    },
    {
      id: 'customer',
      header: 'Customer & Destination',
      accessor: (row) => (
        <div className="flex flex-col">
          <span className="text-sm text-ink">{row.customerNameSnapshot}</span>
          <span className="max-w-xs truncate text-xs text-ink-muted">
            {row.deliveryAddressSnapshot ?? 'No address snapshot'}
          </span>
        </div>
      ),
    },
    {
      id: 'tracking',
      header: 'Tracking',
      accessor: (row) => (
        <span className="font-mono text-xs text-ink-secondary">{row.trackingNumber ?? '—'}</span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.deliveryStatus);
        return <StatusBadge label={meta.label} tone={meta.tone} />;
      },
    },
    {
      id: 'updated',
      header: 'Updated',
      accessor: (row) => <span className="text-xs text-ink-muted">{formatDateTime(row.updatedAt)}</span>,
    },
  ];

  if (deliveryId) {
    const detail = detailQuery.data;
    const d = detail?.delivery;
    const status = d?.deliveryStatus ?? '';
    const statusMeta = getStatusBadgeMeta(status);
    const stageIdx = DELIVERY_STAGE_MAP[status] ?? -1;
    const isTerminal = status === 'DELIVERED' || status === 'CANCELLED' || status === 'RETURNED_TO_SENDER';

    const timelineEntries: TimelineEntry[] =
      detail?.statusHistory.map((h) => ({
        id: h.id,
        title: `${h.fromStatus ? `${h.fromStatus} → ` : ''}${h.toStatus}`,
        description: h.reason ?? h.notes ?? undefined,
        timestamp: formatDateTime(h.occurredAt),
        actor: h.actorType ?? undefined,
        tone:
          h.toStatus === 'DELIVERED'
            ? 'success'
            : h.toStatus === 'FAILED' || h.toStatus === 'RETURNED_TO_SENDER'
              ? 'error'
              : 'neutral',
      })) ?? [];

    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          title={d ? `Delivery ${d.deliveryNumber}` : 'Delivery Detail'}
          subtitle={
            d ? `${d.customerNameSnapshot} · Order ${d.orderNumber}` : 'Loading delivery shipment...'
          }
          breadcrumbs={[
            { label: 'Overview', to: '/' },
            { label: 'Deliveries', to: '/deliveries' },
            { label: d?.deliveryNumber ?? 'Detail' },
          ]}
          className="mb-0"
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => navigate('/deliveries')}>
                Back to Deliveries
              </Button>
              {canManage && d && !isTerminal && (
                <Button
                  variant="secondary"
                  leadingIcon={UserCheck}
                  onClick={() => {
                    setAssigneeMembershipId(d.assignedPersonnelMembershipId ?? '');
                    setAssignOpen(true);
                  }}
                >
                  Assign Personnel
                </Button>
              )}
              {canUpdateStatus && d && !isTerminal && status !== 'OUT_FOR_DELIVERY' && (
                <Button
                  variant="secondary"
                  isLoading={transitionMutation.isPending}
                  onClick={() =>
                    transitionMutation.mutate({
                      id: d.id,
                      targetStatus: status === 'IN_TRANSIT' ? 'OUT_FOR_DELIVERY' : 'IN_TRANSIT',
                    })
                  }
                >
                  {status === 'IN_TRANSIT' ? 'Mark Out for Delivery' : 'Start Transit'}
                </Button>
              )}
              {canUpdateStatus && d && !isTerminal && (
                <Button variant="outline" onClick={() => setAttemptOpen(true)}>
                  Record Attempt
                </Button>
              )}
              {canComplete && d && !isTerminal && (
                <Button leadingIcon={CheckCircle2} onClick={() => setPodOpen(true)}>
                  Confirm POD
                </Button>
              )}
              {canManage && d && !isTerminal && (
                <Button variant="destructive" leadingIcon={XCircle} onClick={() => setFailOpen(true)}>
                  Mark Failed
                </Button>
              )}
            </div>
          }
        />

        {detailQuery.isError && (
          <Alert
            tone="error"
            title="Could not load delivery"
            description={normalizeApiError(detailQuery.error).message}
          />
        )}

        {detailQuery.isLoading ? (
          <Card>
            <p className="m-0 text-sm text-ink-muted">Loading delivery record...</p>
          </Card>
        ) : (
          detail &&
          d && (
            <div className="flex flex-col gap-6">
              {(status === 'FAILED' || status === 'RETURNED_TO_SENDER') && (
                <Alert
                  tone="warning"
                  title="Delivery failed without auto-cancelling the order"
                  description="Per company policy, a failed delivery preserves the original Sales Order. Reassign for redelivery or open a formal Return after warehouse review."
                />
              )}

              <ShipmentStatusTimeline
                deliveryNumber={d.deliveryNumber}
                trackingNumber={d.trackingNumber ?? undefined}
                statusLabel={statusMeta.label}
                statusTone={statusMeta.tone}
                steps={
                  stageIdx >= 0
                    ? [
                      { id: 'pending', label: 'Created', status: stageIdx > 0 ? 'completed' : 'current' },
                      {
                        id: 'assigned',
                        label: 'Assigned',
                        status: stageIdx > 1 ? 'completed' : stageIdx === 1 ? 'current' : 'upcoming',
                      },
                      {
                        id: 'transit',
                        label: 'In Transit',
                        status: stageIdx > 3 ? 'completed' : stageIdx >= 2 ? 'current' : 'upcoming',
                      },
                      {
                        id: 'delivered',
                        label: 'Delivered',
                        status: stageIdx === 5 ? 'completed' : stageIdx === 4 ? 'current' : 'upcoming',
                      },
                    ]
                    : [
                      { id: 'created', label: 'Created', status: 'completed' },
                      { id: 'failed', label: statusMeta.label, status: 'failed' },
                    ]
                }
                entries={timelineEntries}
              />

              <Tabs
                activeId={detailTab}
                onChange={setDetailTab}
                items={[
                  {
                    id: 'overview',
                    label: 'Shipment & POD',
                    content: (
                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <Card>
                          <h2 className="m-0 text-base font-semibold text-ink">Recipient & Destination</h2>
                          <dl className="m-0 mt-3 grid grid-cols-1 gap-2 text-sm">
                            <div>
                              <dt className="text-xs text-ink-muted">Customer</dt>
                              <dd className="m-0 font-medium text-ink">{d.customerNameSnapshot}</dd>
                            </div>
                            <div>
                              <dt className="text-xs text-ink-muted">Phone</dt>
                              <dd className="m-0 text-ink-secondary">{d.customerPhoneSnapshot ?? 'Not provided'}</dd>
                            </div>
                            <div>
                              <dt className="text-xs text-ink-muted">Address</dt>
                              <dd className="m-0 text-ink-secondary">
                                {d.deliveryAddressSnapshot ?? 'No delivery address recorded'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-ink-muted">Assigned Membership UUID</dt>
                              <dd className="m-0 font-mono text-xs text-ink-secondary">
                                {d.assignedPersonnelMembershipId ?? 'Unassigned'}
                              </dd>
                            </div>
                          </dl>
                        </Card>

                        <Card>
                          <h2 className="m-0 text-base font-semibold text-ink">Proof of Delivery (POD)</h2>
                          {detail.proofOfDelivery ? (
                            <dl className="m-0 mt-3 grid grid-cols-1 gap-2 text-sm">
                              <div>
                                <dt className="text-xs text-ink-muted">Received By</dt>
                                <dd className="m-0 font-medium text-ink">
                                  {detail.proofOfDelivery.receivedByName}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-xs text-ink-muted">Confirmed At</dt>
                                <dd className="m-0 text-ink-secondary">
                                  {formatDateTime(detail.proofOfDelivery.confirmedAt)}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-xs text-ink-muted">Signature Reference</dt>
                                <dd className="m-0 font-mono text-xs text-ink-secondary">
                                  {detail.proofOfDelivery.signatureReference ?? 'None'}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-xs text-ink-muted">Photo Reference</dt>
                                <dd className="m-0 font-mono text-xs text-ink-secondary">
                                  {detail.proofOfDelivery.photoReference ?? 'None'}
                                </dd>
                              </div>
                            </dl>
                          ) : (
                            <p className="m-0 mt-3 text-sm text-ink-muted">
                              POD has not been recorded yet. Use Confirm POD when the shipment is handed over.
                            </p>
                          )}
                        </Card>
                      </div>
                    ),
                  },
                  {
                    id: 'attempts',
                    label: `Attempts (${detail.attempts.length})`,
                    content:
                      detail.attempts.length === 0 ? (
                        <EmptyState
                          title="No delivery attempts logged"
                          description="Log unsuccessful attempts if the recipient is unavailable."
                        />
                      ) : (
                        <div className="flex flex-col gap-3">
                          {detail.attempts.map((a) => (
                            <Card key={a.id} className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="m-0 text-sm font-medium text-ink">
                                  Attempt #{a.attemptNumber} — {a.failureReason ?? a.attemptStatus}
                                </p>
                                {a.notes && <p className="m-0 text-xs text-ink-muted">{a.notes}</p>}
                              </div>
                              <span className="text-xs text-ink-muted">{formatDateTime(a.attemptedAt)}</span>
                            </Card>
                          ))}
                        </div>
                      ),
                  },
                ]}
              />
            </div>
          )
        )}

        <Modal
          open={assignOpen}
          onClose={() => setAssignOpen(false)}
          isLoading={assignMutation.isPending}
          title="Assign Delivery Personnel"
          description="Enter the delivery personnel membership UUID from company staff records."
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={assignMutation.isPending} onClick={() => setAssignOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={!assigneeMembershipId.trim()}
                isLoading={assignMutation.isPending}
                onClick={() => {
                  if (d) assignMutation.mutate(d.id);
                }}
              >
                Assign
              </Button>
            </div>
          }
        >
          <div className="flex flex-col gap-3">
            <FormField label="Personnel Membership UUID" htmlFor="assign-membership-id" required>
              <TextInput
                id="assign-membership-id"
                value={assigneeMembershipId}
                placeholder="UUID of active company membership"
                onChange={(e) => setAssigneeMembershipId(e.target.value)}
              />
            </FormField>
            <FormField label="Notes" htmlFor="assign-notes">
              <Textarea id="assign-notes" rows={2} value={assignNotes} onChange={(e) => setAssignNotes(e.target.value)} />
            </FormField>
          </div>
        </Modal>

        <Modal
          open={attemptOpen}
          onClose={() => setAttemptOpen(false)}
          isLoading={attemptMutation.isPending}
          title="Record Delivery Attempt"
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={attemptMutation.isPending} onClick={() => setAttemptOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={!attemptReason.trim()}
                isLoading={attemptMutation.isPending}
                onClick={() => {
                  if (d) attemptMutation.mutate(d.id);
                }}
              >
                Log Attempt
              </Button>
            </div>
          }
        >
          <div className="flex flex-col gap-3">
            <FormField label="Attempt Status" htmlFor="attempt-status" required>
              <Select
                id="attempt-status"
                value={attemptMarkFailed ? 'FAILED' : attemptStatus}
                disabled={attemptMarkFailed}
                options={[
                  { value: 'CUSTOMER_UNAVAILABLE', label: 'Customer Unavailable' },
                  { value: 'ADDRESS_NOT_FOUND', label: 'Address Not Found' },
                  { value: 'REFUSED', label: 'Refused by Recipient' },
                  { value: 'RESCHEDULED', label: 'Rescheduled' },
                  { value: 'FAILED', label: 'Failed Attempt' },
                ]}
                onChange={(e) => setAttemptStatus(e.target.value)}
              />
            </FormField>
            <FormField label="Attempt Outcome / Failure Reason" htmlFor="attempt-reason" required>
              <TextInput
                id="attempt-reason"
                value={attemptReason}
                placeholder="Recipient unreachable at site"
                onChange={(e) => setAttemptReason(e.target.value)}
              />
            </FormField>
            <FormField label="Notes" htmlFor="attempt-notes">
              <Textarea id="attempt-notes" rows={2} value={attemptNotes} onChange={(e) => setAttemptNotes(e.target.value)} />
            </FormField>
            <Checkbox
              label="Mark overall delivery as failed immediately (does not cancel sales order)"
              checked={attemptMarkFailed}
              onChange={(e) => setAttemptMarkFailed(e.target.checked)}
            />
          </div>
        </Modal>

        <Modal
          open={podOpen}
          onClose={() => setPodOpen(false)}
          isLoading={podMutation.isPending}
          title="Confirm Proof of Delivery (POD)"
          description="Evidence references use URL/reference strings in v1 (GAP-10 Option A)."
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={podMutation.isPending} onClick={() => setPodOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={!receivedByName.trim()}
                isLoading={podMutation.isPending}
                onClick={() => {
                  if (d) podMutation.mutate(d.id);
                }}
              >
                Complete Delivery
              </Button>
            </div>
          }
        >
          <div className="flex flex-col gap-3">
            <FormField label="Received By Name" htmlFor="pod-received-by" required>
              <TextInput
                id="pod-received-by"
                value={receivedByName}
                placeholder="Full name of recipient"
                onChange={(e) => setReceivedByName(e.target.value)}
              />
            </FormField>
            <FormField label="Signature Reference" htmlFor="pod-signature">
              <FileUpload
                id="pod-signature"
                value={signatureReference}
                onChange={setSignatureReference}
                placeholder="https://... or sig-ref-..."
              />
            </FormField>
            <FormField label="Photo Reference" htmlFor="pod-photo">
              <FileUpload
                id="pod-photo"
                showPreview
                value={photoReference}
                onChange={setPhotoReference}
                placeholder="https://... or pod-photo-..."
              />
            </FormField>
            <FormField label="Confirmation Notes" htmlFor="pod-notes">
              <Textarea id="pod-notes" rows={2} value={podNotes} onChange={(e) => setPodNotes(e.target.value)} />
            </FormField>
          </div>
        </Modal>

        <ConfirmationDialog
          open={failOpen}
          onClose={() => setFailOpen(false)}
          onConfirm={async (reason) => {
            if (d && reason) await failMutation.mutateAsync({ id: d.id, reason });
          }}
          variant="destructive"
          requireReason
          reasonLabel="Failure Reason"
          isLoading={failMutation.isPending}
          title="Mark Delivery Failed"
          impactSummary="Marks the delivery as failed. The underlying Sales Order is never automatically cancelled or returned."
          confirmLabel="Mark Delivery Failed"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Delivery & Shipments"
        subtitle="Manage dispatched shipments, courier assignments, attempts, and Proof of Delivery."
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Deliveries' }]}
        className="mb-0"
        actions={
          canManage ? (
            <Button leadingIcon={Plus} onClick={() => void openCreateModal()}>
              Create Delivery
            </Button>
          ) : undefined
        }
      />

      <SummaryStrip columns={4}>
        {metrics.map((m) => (
          <KpiCard key={m.id} label={m.label} value={m.value} />
        ))}
      </SummaryStrip>

      <FilterBar
        searchSlot={
          <SearchInput
            value={searchQuery}
            placeholder="Search delivery #, order #, customer, tracking..."
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        }
        filtersSlot={
          <Select
            aria-label="Filter delivery status"
            value={statusFilter}
            options={[
              { value: '', label: 'All statuses' },
              { value: 'PENDING', label: 'Pending' },
              { value: 'ASSIGNED', label: 'Assigned' },
              { value: 'READY_FOR_DELIVERY', label: 'Ready for Delivery' },
              { value: 'IN_TRANSIT', label: 'In Transit' },
              { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
              { value: 'ATTEMPTED', label: 'Attempted' },
              { value: 'DELIVERED', label: 'Delivered' },
              { value: 'FAILED', label: 'Failed' },
              { value: 'RETURNED_TO_SENDER', label: 'Returned to Sender' },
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
          title="Could not load deliveries"
          description={normalizeApiError(listQuery.error).message}
        />
      )}

      <DataTable
        columns={columns}
        data={filteredDeliveries}
        getRowKey={(row) => row.id}
        isLoading={listQuery.isLoading}
        emptyState={{
          title: 'No deliveries found',
          description: 'Create a delivery after a fulfillment is dispatched.',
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

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        isLoading={createMutation.isPending}
        title="Create Delivery from Dispatched Fulfillment"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={createMutation.isPending} onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!createFulfillmentId.trim()}
              isLoading={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              Create Delivery
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          {dispatchedFulfillments.length > 0 ? (
            <FormField label="Dispatched Fulfillment" htmlFor="create-deliv-fulfillment" required>
              <Select
                id="create-deliv-fulfillment"
                value={createFulfillmentId}
                options={dispatchedFulfillments.map((f) => ({
                  value: f.id,
                  label: `${f.fulfillmentNumber} · Order ${f.orderNumber}`,
                }))}
                onChange={(e) => setCreateFulfillmentId(e.target.value)}
              />
            </FormField>
          ) : (
            <FormField label="Fulfillment UUID" htmlFor="create-deliv-fulfillment-uuid" required>
              <TextInput
                id="create-deliv-fulfillment-uuid"
                value={createFulfillmentId}
                placeholder="Dispatched fulfillment UUID"
                onChange={(e) => setCreateFulfillmentId(e.target.value)}
              />
            </FormField>
          )}
          <FormField label="Tracking Number" htmlFor="create-deliv-tracking">
            <TextInput
              id="create-deliv-tracking"
              value={createTrackingNumber}
              placeholder="Optional carrier or waybill tracking #"
              onChange={(e) => setCreateTrackingNumber(e.target.value)}
            />
          </FormField>
          <FormField label="Delivery Address Override" htmlFor="create-deliv-address">
            <TextInput
              id="create-deliv-address"
              value={createAddress}
              placeholder="Leave blank to inherit order snapshot"
              onChange={(e) => setCreateAddress(e.target.value)}
            />
          </FormField>
          <FormField label="Notes" htmlFor="create-deliv-notes">
            <Textarea id="create-deliv-notes" rows={2} value={createNotes} onChange={(e) => setCreateNotes(e.target.value)} />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
