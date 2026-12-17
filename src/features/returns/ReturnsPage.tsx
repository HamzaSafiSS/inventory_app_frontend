import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ClipboardCheck, DollarSign, Plus, XCircle } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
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
import { ReturnStatusDisplay } from '../../components/domain/ReturnStatusDisplay';
import { Alert, useToast } from '../../components/feedback';
import { Card } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { ConfirmationDialog, Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { catalogService } from '../../services/catalogService';
import { returnsService } from '../../services/returnsService';
import { salesService } from '../../services/salesService';
import type { TrackingConfigurationView } from '../../types/catalog';
import type {
  RefundDetailView,
  RefundView,
  ReturnDetailView,
  ReturnItemView,
  ReturnView,
  SalesOrderDetailView,
  SalesOrderView,
} from '../../types/sales';
import { formatCurrency, formatDate, formatQuantity } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

interface InspectionBucketDraft {
  receivedQuantity: string;
  restockedQuantity: string;
  damagedQuantity: string;
  quarantinedQuantity: string;
  rejectedQuantity: string;
  disposition: string;
  inspectionNotes: string;
  batchNumber: string;
  manufactureDate: string;
  expiryDate: string;
  restockedSerialsText: string;
  damagedSerialsText: string;
  quarantinedSerialsText: string;
}

function defaultInspectDraft(item: ReturnItemView): InspectionBucketDraft {
  const remainingToInspect = Math.max(0, item.approvedQuantity - item.receivedQuantity);
  const qtyStr = String(remainingToInspect > 0 ? remainingToInspect : item.approvedQuantity);
  return {
    receivedQuantity: qtyStr,
    restockedQuantity: qtyStr,
    damagedQuantity: '0',
    quarantinedQuantity: '0',
    rejectedQuantity: '0',
    disposition: 'RESTOCK',
    inspectionNotes: '',
    batchNumber: '',
    manufactureDate: '',
    expiryDate: '',
    restockedSerialsText: '',
    damagedSerialsText: '',
    quarantinedSerialsText: '',
  };
}

function parseSerialNumbers(raw: string): string[] {
  return raw
    .split(/[\r\n,]+/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function validateInspectionDrafts(
  detail: ReturnDetailView | undefined,
  drafts: Record<string, InspectionBucketDraft>,
  trackingByVariantId: Record<string, TrackingConfigurationView | null | undefined>
): { valid: boolean; message: string | null } {
  if (!detail) return { valid: false, message: 'No return loaded.' };
  for (const item of detail.items) {
    const draft = drafts[item.id] ?? defaultInspectDraft(item);
    const received = Number(draft.receivedQuantity || 0);
    const restocked = Number(draft.restockedQuantity || 0);
    const damaged = Number(draft.damagedQuantity || 0);
    const quarantined = Number(draft.quarantinedQuantity || 0);
    const rejected = Number(draft.rejectedQuantity || 0);
    const sum = restocked + damaged + quarantined + rejected;
    if (received <= 0) {
      return { valid: false, message: `Received quantity for ${item.skuSnapshot} must be greater than zero.` };
    }
    if (Math.abs(sum - received) > 0.0001) {
      return {
        valid: false,
        message: `Bucket total (${sum}) for ${item.skuSnapshot} must equal received quantity (${received}).`,
      };
    }

    const tracking = trackingByVariantId[item.productVariantId];
    const touchesInventory = restocked + damaged + quarantined > 0.0001;
    const restockedSerials = parseSerialNumbers(draft.restockedSerialsText);
    const damagedSerials = parseSerialNumbers(draft.damagedSerialsText);
    const quarantinedSerials = parseSerialNumbers(draft.quarantinedSerialsText);

    if (tracking && touchesInventory) {
      if (tracking.batchTrackingEnabled && !draft.batchNumber.trim()) {
        return {
          valid: false,
          message: `Batch number is required for batch-tracked item ${item.skuSnapshot}.`,
        };
      }
      if (tracking.expiryTrackingEnabled && !draft.expiryDate.trim()) {
        return {
          valid: false,
          message: `Expiry date is required for expiry-tracked item ${item.skuSnapshot}.`,
        };
      }
      if (
        draft.manufactureDate.trim() &&
        draft.expiryDate.trim() &&
        draft.expiryDate < draft.manufactureDate
      ) {
        return {
          valid: false,
          message: `Expiry date cannot precede manufacture date for ${item.skuSnapshot}.`,
        };
      }
      if (tracking.serialTrackingEnabled) {
        if (!Number.isInteger(restocked) || !Number.isInteger(damaged) || !Number.isInteger(quarantined)) {
          return {
            valid: false,
            message: `Serial-tracked quantities must be whole numbers for ${item.skuSnapshot}.`,
          };
        }
        if (restockedSerials.length !== restocked) {
          return {
            valid: false,
            message: `Restocked serial count (${restockedSerials.length}) must match restocked quantity (${restocked}) for ${item.skuSnapshot}.`,
          };
        }
        if (damagedSerials.length !== damaged) {
          return {
            valid: false,
            message: `Damaged serial count (${damagedSerials.length}) must match damaged quantity (${damaged}) for ${item.skuSnapshot}.`,
          };
        }
        if (quarantinedSerials.length !== quarantined) {
          return {
            valid: false,
            message: `Quarantined serial count (${quarantinedSerials.length}) must match quarantined quantity (${quarantined}) for ${item.skuSnapshot}.`,
          };
        }
        const combined = [...restockedSerials, ...damagedSerials, ...quarantinedSerials];
        if (new Set(combined).size !== combined.length) {
          return {
            valid: false,
            message: `Duplicate serial numbers are not allowed for ${item.skuSnapshot}.`,
          };
        }
      }
    }
  }
  return { valid: true, message: null };
}

export function ReturnsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { returnId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { companyId: activeCompanyId, hasPermission } = useActiveScope();

  const isRefundRoute = location.pathname.startsWith('/refunds');
  const canViewReturns = hasPermission(PERMISSIONS.REFUND_VIEW);
  const canCreateReturn = hasPermission(PERMISSIONS.REFUND_CREATE);
  const canApproveReturn = hasPermission(PERMISSIONS.REFUND_APPROVE);
  const canInspectReturn = hasPermission(PERMISSIONS.REFUND_CREATE);
  const canViewRefunds = hasPermission(PERMISSIONS.REFUND_VIEW);
  const canManageRefunds = hasPermission(PERMISSIONS.REFUND_CREATE);
  const canApproveRefunds = hasPermission(PERMISSIONS.REFUND_APPROVE);

  const [activeTab, setActiveTab] = useState(isRefundRoute ? 'refunds' : 'returns');

  const [retStatusFilter, setRetStatusFilter] = useState('');
  const [retSearch, setRetSearch] = useState('');
  const [retPage, setRetPage] = useState(0);
  const [retSize, setRetSize] = useState(20);

  const [refStatusFilter, setRefStatusFilter] = useState('');
  const [refSearch, setRefSearch] = useState('');
  const [refPage, setRefPage] = useState(0);
  const [refSize, setRefSize] = useState(20);

  const [createRetOpen, setCreateRetOpen] = useState(false);
  const [orderOptions, setOrderOptions] = useState<SalesOrderView[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<SalesOrderDetailView | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [returnCondition, setReturnCondition] = useState('OTHER');
  const [returnNotes, setReturnNotes] = useState('');
  const [returnQtyMap, setReturnQtyMap] = useState<Record<string, string>>({});

  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  const [inspectOpen, setInspectOpen] = useState(false);
  const [inspectNotes, setInspectNotes] = useState('');
  const [inspectDrafts, setInspectDrafts] = useState<Record<string, InspectionBucketDraft>>({});

  const [refundCreateOpen, setRefundCreateOpen] = useState(false);
  const [refundReference, setRefundReference] = useState('');
  const [refundPayRef, setRefundPayRef] = useState('');
  const [refundNotes, setRefundNotes] = useState('');
  const [refundAmountMap, setRefundAmountMap] = useState<Record<string, string>>({});

  const [selectedRefundDetail, setSelectedRefundDetail] = useState<RefundDetailView | null>(null);
  const [recordRefundDialog, setRecordRefundDialog] = useState<RefundView | null>(null);
  const [settlePayRef, setSettlePayRef] = useState('');

  const returnsQuery = useQuery({
    queryKey: ['returns', 'list', activeCompanyId, retStatusFilter, retPage, retSize],
    queryFn: () =>
      returnsService.listReturns({
        status: retStatusFilter || undefined,
        page: retPage,
        size: retSize,
      }),
    enabled: Boolean(activeCompanyId) && canViewReturns && !returnId,
  });

  const refundsQuery = useQuery({
    queryKey: ['refunds', 'list', activeCompanyId, refStatusFilter, refPage, refSize],
    queryFn: () =>
      returnsService.listRefunds({
        status: refStatusFilter || undefined,
        page: refPage,
        size: refSize,
      }),
    enabled: Boolean(activeCompanyId) && canViewRefunds && !returnId,
  });

  const detailQuery = useQuery({
    queryKey: ['returns', 'detail', activeCompanyId, returnId],
    queryFn: () => returnsService.getReturn(returnId!),
    enabled: Boolean(activeCompanyId) && Boolean(returnId) && canViewReturns,
  });

  const detailVariantIds = useMemo(
    () => Array.from(new Set((detailQuery.data?.items ?? []).map((item) => item.productVariantId))),
    [detailQuery.data?.items]
  );

  const canViewProducts = hasPermission(PERMISSIONS.PRODUCT_VIEW);

  const variantTrackingQuery = useQuery({
    queryKey: ['returns', 'variant-tracking', activeCompanyId, detailVariantIds],
    queryFn: async () => {
      const entries = await Promise.all(
        detailVariantIds.map(async (variantId) => {
          const variant = await catalogService.getVariant(variantId);
          return [variantId, variant.trackingConfiguration] as const;
        })
      );
      return Object.fromEntries(entries) as Record<string, TrackingConfigurationView | null>;
    },
    enabled:
      Boolean(activeCompanyId) &&
      canInspectReturn &&
      canViewProducts &&
      detailVariantIds.length > 0,
  });

  const trackingByVariantId = variantTrackingQuery.data ?? {};

  const createReturnMutation = useMutation({
    mutationFn: () => {
      if (!selectedOrderDetail) throw new Error('Select a sales order');
      const selectedLines = selectedOrderDetail.items
        .filter((item) => Number(returnQtyMap[item.id] ?? 0) > 0)
        .map((item) => ({
          salesOrderItemId: item.id,
          quantity: Number(returnQtyMap[item.id]),
          returnCondition,
        }));
      return returnsService.createReturn({
        salesOrderId: selectedOrderDetail.id,
        returnReason: returnReason.trim(),
        notes: returnNotes.trim() || undefined,
        items: selectedLines,
      });
    },
    onSuccess: (created) => {
      setCreateRetOpen(false);
      setReturnReason('');
      setReturnNotes('');
      pushToast({ title: 'Internal return created', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['returns'] });
      navigate(`/returns/${created.returnRequest.id}`);
    },
    onError: (err) => {
      pushToast({ title: 'Cannot create return', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const approveReturnMutation = useMutation({
    mutationFn: (id: string) => returnsService.approveReturn(id),
    onSuccess: () => {
      setApproveOpen(false);
      pushToast({ title: 'Return approved for inspection', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['returns'] });
    },
    onError: (err) => {
      pushToast({ title: 'Approval failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const rejectReturnMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      returnsService.rejectReturn(id, reason),
    onSuccess: () => {
      setRejectOpen(false);
      pushToast({ title: 'Return rejected', tone: 'warning' });
      void queryClient.invalidateQueries({ queryKey: ['returns'] });
    },
    onError: (err) => {
      pushToast({ title: 'Rejection failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const inspectMutation = useMutation({
    mutationFn: (detailView: ReturnDetailView) =>
      returnsService.inspectReturn(detailView.returnRequest.id, {
        notes: inspectNotes.trim() || undefined,
        items: detailView.items.map((item) => {
          const d = inspectDrafts[item.id] ?? defaultInspectDraft(item);
          const restockedSerials = parseSerialNumbers(d.restockedSerialsText);
          const damagedSerials = parseSerialNumbers(d.damagedSerialsText);
          const quarantinedSerials = parseSerialNumbers(d.quarantinedSerialsText);
          return {
            returnItemId: item.id,
            receivedQuantity: Number(d.receivedQuantity || 0),
            restockedQuantity: Number(d.restockedQuantity || 0),
            damagedQuantity: Number(d.damagedQuantity || 0),
            quarantinedQuantity: Number(d.quarantinedQuantity || 0),
            rejectedQuantity: Number(d.rejectedQuantity || 0),
            disposition: d.disposition,
            inspectionNotes: d.inspectionNotes.trim() || undefined,
            batchNumber: d.batchNumber.trim() || undefined,
            manufactureDate: d.manufactureDate || undefined,
            expiryDate: d.expiryDate || undefined,
            restockedSerialNumbers: restockedSerials.length > 0 ? restockedSerials : undefined,
            damagedSerialNumbers: damagedSerials.length > 0 ? damagedSerials : undefined,
            quarantinedSerialNumbers: quarantinedSerials.length > 0 ? quarantinedSerials : undefined,
          };
        }),
      }),
    onSuccess: () => {
      setInspectOpen(false);
      pushToast({
        title: 'Inspection recorded',
        message: 'Only resaleable restocked quantities were returned to available FIFO inventory.',
        tone: 'success',
      });
      void queryClient.invalidateQueries({ queryKey: ['returns'] });
      void queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) => {
      pushToast({ title: 'Inspection failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const createRefundMutation = useMutation({
    mutationFn: (detailView: ReturnDetailView) => {
      const refundItems = detailView.items
        .filter((item) => Number(refundAmountMap[item.id] ?? 0) > 0)
        .map((item) => {
          const amount = Number(refundAmountMap[item.id]);
          return {
            returnItemId: item.id,
            quantity: item.receivedQuantity > 0 ? item.receivedQuantity : item.approvedQuantity,
            productAmount: amount,
            refundAmount: amount,
          };
        });
      return returnsService.createRefund({
        returnRequestId: detailView.returnRequest.id,
        refundReference: refundReference.trim() || undefined,
        currency: detailView.returnRequest.currency,
        paymentReference: refundPayRef.trim() || undefined,
        notes: refundNotes.trim() || undefined,
        items: refundItems,
      });
    },
    onSuccess: (created) => {
      setRefundCreateOpen(false);
      setSelectedRefundDetail(created);
      pushToast({
        title: 'Refund recorded',
        message: `Remaining refundable balance: ${formatCurrency(created.remainingRefundableAmount, created.refund.currency)}`,
        tone: 'success',
      });
      void queryClient.invalidateQueries({ queryKey: ['refunds'] });
    },
    onError: (err) => {
      pushToast({ title: 'Refund creation failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const settleRefundMutation = useMutation({
    mutationFn: (refund: RefundView) =>
      returnsService.recordRefund(refund.id, {
        paymentReference: settlePayRef.trim() || undefined,
      }),
    onSuccess: (updated) => {
      setRecordRefundDialog(null);
      setSettlePayRef('');
      setSelectedRefundDetail(updated);
      pushToast({
        title: 'Refund marked settled',
        message: 'Recorded externally (cash / bank transfer / mobile money); no payment gateway was invoked.',
        tone: 'success',
      });
      void queryClient.invalidateQueries({ queryKey: ['refunds'] });
    },
    onError: (err) => {
      pushToast({ title: 'Settlement failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const openCreateReturnModal = async (preferredOrderId?: string) => {
    setCreateRetOpen(true);
    if (!hasPermission(PERMISSIONS.ORDER_VIEW)) {
      if (preferredOrderId) {
        setSelectedOrderId(preferredOrderId);
      }
      return;
    }
    try {
      const orders = await salesService.listOrders({ size: 50 });
      const returnableStatuses = new Set(['PARTIALLY_DISPATCHED', 'DISPATCHED', 'DELIVERED']);
      const eligibleOrders = orders.items.filter((o) => returnableStatuses.has(o.status));
      const candidateOptions = eligibleOrders.length > 0 ? eligibleOrders : orders.items;
      setOrderOptions(candidateOptions);
      const initialOrderId =
        (preferredOrderId && candidateOptions.some((o) => o.id === preferredOrderId)
          ? preferredOrderId
          : preferredOrderId) || candidateOptions[0]?.id;
      if (initialOrderId) {
        setSelectedOrderId(initialOrderId);
        const od = await salesService.getOrder(initialOrderId);
        setSelectedOrderDetail(od);
      }
    } catch {
      if (preferredOrderId) {
        setSelectedOrderId(preferredOrderId);
      }
    }
  };

  useEffect(() => {
    const queryOrderId = searchParams.get('salesOrderId');
    if (!queryOrderId || returnId || !canCreateReturn || !activeCompanyId) return;
    let active = true;
    const hydrateFromQuery = async () => {
      try {
        if (hasPermission(PERMISSIONS.ORDER_VIEW)) {
          const orders = await salesService.listOrders({ size: 50 });
          const returnableStatuses = new Set(['PARTIALLY_DISPATCHED', 'DISPATCHED', 'DELIVERED']);
          const eligibleOrders = orders.items.filter((o) => returnableStatuses.has(o.status));
          const candidateOptions = eligibleOrders.length > 0 ? eligibleOrders : orders.items;
          const od = await salesService.getOrder(queryOrderId);
          if (!active) return;
          setOrderOptions(candidateOptions);
          setSelectedOrderId(queryOrderId);
          setSelectedOrderDetail(od);
        } else {
          await Promise.resolve();
          if (!active) return;
          setSelectedOrderId(queryOrderId);
        }
        setCreateRetOpen(true);
        const next = new URLSearchParams(searchParams);
        next.delete('salesOrderId');
        setSearchParams(next, { replace: true });
      } catch {
        if (!active) return;
        setSelectedOrderId(queryOrderId);
        setCreateRetOpen(true);
      }
    };
    void hydrateFromQuery();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, returnId, canCreateReturn, activeCompanyId]);

  const handleOrderSelectChange = async (orderId: string) => {
    setSelectedOrderId(orderId);
    if (!orderId) {
      setSelectedOrderDetail(null);
      return;
    }
    try {
      const od = await salesService.getOrder(orderId);
      setSelectedOrderDetail(od);
    } catch {
      setSelectedOrderDetail(null);
    }
  };

  const handleOpenRefundDetail = async (refund: RefundView) => {
    try {
      const info = await returnsService.getRefund(refund.id);
      setSelectedRefundDetail(info);
    } catch (err) {
      pushToast({
        title: 'Could not load refund detail',
        message: normalizeApiError(err).message,
        tone: 'error',
      });
    }
  };

  const returnsList = useMemo(() => returnsQuery.data?.items ?? [], [returnsQuery.data?.items]);
  const retTotal = returnsQuery.data?.totalElements ?? 0;
  const retTotalPages = Math.max(1, returnsQuery.data?.totalPages ?? 1);

  const refundsList = useMemo(() => refundsQuery.data?.items ?? [], [refundsQuery.data?.items]);
  const refTotal = refundsQuery.data?.totalElements ?? 0;
  const refTotalPages = Math.max(1, refundsQuery.data?.totalPages ?? 1);

  const filteredReturns = useMemo(() => {
    const q = retSearch.trim().toLowerCase();
    if (!q) return returnsList;
    return returnsList.filter(
      (r) =>
        r.returnNumber.toLowerCase().includes(q) ||
        r.orderNumberSnapshot.toLowerCase().includes(q) ||
        r.customerNameSnapshot.toLowerCase().includes(q)
    );
  }, [retSearch, returnsList]);

  const filteredRefunds = useMemo(() => {
    const q = refSearch.trim().toLowerCase();
    if (!q) return refundsList;
    return refundsList.filter(
      (r) =>
        r.refundReference.toLowerCase().includes(q) ||
        r.returnNumber.toLowerCase().includes(q) ||
        r.orderNumber.toLowerCase().includes(q)
    );
  }, [refSearch, refundsList]);

  const returnColumns: DataTableColumn<ReturnView>[] = [
    {
      id: 'returnNumber',
      header: 'Return #',
      accessor: (row) => (
        <div className="flex flex-col">
          <Link
            to={`/returns/${row.id}`}
            className="font-mono text-xs font-semibold text-brand hover:underline"
          >
            {row.returnNumber}
          </Link>
          <span className="text-xs text-ink-muted">Order {row.orderNumberSnapshot}</span>
        </div>
      ),
    },
    {
      id: 'customer',
      header: 'Customer',
      accessor: (row) => <span className="text-sm text-ink">{row.customerNameSnapshot}</span>,
    },
    {
      id: 'reason',
      header: 'Reason',
      accessor: (row) => <span className="text-xs text-ink-secondary">{row.returnReason}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.returnStatus);
        return <StatusBadge label={meta.label} tone={meta.tone} />;
      },
    },
    {
      id: 'requestedAt',
      header: 'Requested',
      accessor: (row) => <span className="text-xs text-ink-muted">{formatDate(row.requestedAt)}</span>,
    },
  ];

  const refundColumns: DataTableColumn<RefundView>[] = [
    {
      id: 'refundReference',
      header: 'Refund Ref',
      accessor: (row) => (
        <button
          type="button"
          className="cursor-pointer border-0 bg-transparent p-0 font-mono text-xs font-semibold text-brand hover:underline"
          onClick={() => void handleOpenRefundDetail(row)}
        >
          {row.refundReference}
        </button>
      ),
    },
    {
      id: 'links',
      header: 'Return / Order',
      accessor: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          {row.returnNumber} · {row.orderNumber}
        </span>
      ),
    },
    {
      id: 'amount',
      header: 'Amount',
      accessor: (row) => (
        <span className="font-mono text-xs font-semibold tabular-nums">
          {formatCurrency(row.refundAmount, row.currency)}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.refundStatus);
        return <StatusBadge label={meta.label} tone={meta.tone} />;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      accessor: (row) =>
        canApproveRefunds && row.refundStatus !== 'RECORDED' && row.refundStatus !== 'REJECTED' ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSettlePayRef(row.paymentReference ?? '');
              setRecordRefundDialog(row);
            }}
          >
            Record Payout
          </Button>
        ) : (
          <span className="text-xs text-ink-muted">
            {row.settledAt ? formatDate(row.settledAt) : '—'}
          </span>
        ),
    },
  ];

  if (returnId) {
    const detail = detailQuery.data;
    const req = detail?.returnRequest;
    const status = req?.returnStatus ?? '';
    const statusMeta = getStatusBadgeMeta(status);
    const totalRestocked = detail?.items.reduce((sum, i) => sum + i.restockedQuantity, 0) ?? 0;
    const totalDamaged = detail?.items.reduce((sum, i) => sum + i.damagedQuantity, 0) ?? 0;
    const totalQuarantined = detail?.items.reduce((sum, i) => sum + i.quarantinedQuantity, 0) ?? 0;
    const totalRejected = detail?.items.reduce((sum, i) => sum + i.rejectedQuantity, 0) ?? 0;
    const inspectionValidation = validateInspectionDrafts(detail, inspectDrafts, trackingByVariantId);

    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          title={req ? `Return ${req.returnNumber}` : 'Return Detail'}
          subtitle={
            req
              ? `Internal Return · Order ${req.orderNumberSnapshot} · ${req.customerNameSnapshot}`
              : 'Loading internal return...'
          }
          breadcrumbs={[
            { label: 'Overview', to: '/' },
            { label: 'Returns & Refunds', to: '/returns' },
            { label: req?.returnNumber ?? 'Detail' },
          ]}
          className="mb-0"
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => navigate('/returns')}>
                Back to Returns
              </Button>
              {canApproveReturn && status === 'REQUESTED' && (
                <>
                  <Button leadingIcon={CheckCircle2} onClick={() => setApproveOpen(true)}>
                    Approve Return
                  </Button>
                  <Button variant="destructive" leadingIcon={XCircle} onClick={() => setRejectOpen(true)}>
                    Reject
                  </Button>
                </>
              )}
              {canInspectReturn && (status === 'APPROVED' || status === 'RECEIVED') && (
                <Button
                  leadingIcon={ClipboardCheck}
                  onClick={() => {
                    inspectMutation.reset();
                    setInspectOpen(true);
                  }}
                >
                  Inspect & Disposition
                </Button>
              )}
              {canManageRefunds &&
                (status === 'INSPECTED' || status === 'COMPLETED') && (
                  <Button variant="secondary" leadingIcon={DollarSign} onClick={() => setRefundCreateOpen(true)}>
                    Create Refund
                  </Button>
                )}
            </div>
          }
        />

        {detailQuery.isError && (
          <Alert
            tone="error"
            title="Could not load return"
            description={normalizeApiError(detailQuery.error).message}
          />
        )}

        {detailQuery.isLoading ? (
          <Card>
            <p className="m-0 text-sm text-ink-muted">Loading return request...</p>
          </Card>
        ) : (
          detail &&
          req && (
            <div className="flex flex-col gap-6">
              <Alert
                tone="info"
                title="Internal returns policy & resaleable restocking"
                description="Customer portal returns are deferred in v1. During inspection, only Resaleable Restocked quantities return to available FIFO inventory; Damaged and Quarantined stock remains excluded from sellable balances."
              />

              <ReturnStatusDisplay
                returnNumber={req.returnNumber}
                statusLabel={statusMeta.label}
                statusTone={statusMeta.tone}
                restocked={totalRestocked}
                damaged={totalDamaged}
                quarantined={totalQuarantined}
                rejected={totalRejected}
              />

              <Card className="flex flex-col gap-3">
                <h2 className="m-0 text-base font-semibold text-ink">Returned Lines</h2>
                <DataTable
                  data={detail.items}
                  getRowKey={(item) => item.id}
                  density="compact"
                  columns={[
                    {
                      id: 'sku',
                      header: 'SKU / Product',
                      accessor: (item) => (
                        <div>
                          <span className="font-mono text-xs font-semibold">{item.skuSnapshot}</span>
                          <div className="text-xs text-ink-muted">
                            {item.productNameSnapshot} · {item.variantNameSnapshot}
                          </div>
                        </div>
                      ),
                    },
                    {
                      id: 'requested',
                      header: 'Requested',
                      align: 'right',
                      numeric: true,
                      accessor: (item) => formatQuantity(item.requestedQuantity),
                    },
                    {
                      id: 'approved',
                      header: 'Approved',
                      align: 'right',
                      numeric: true,
                      accessor: (item) => formatQuantity(item.approvedQuantity),
                    },
                    {
                      id: 'received',
                      header: 'Received',
                      align: 'right',
                      numeric: true,
                      accessor: (item) => formatQuantity(item.receivedQuantity),
                    },
                    {
                      id: 'restocked',
                      header: 'Restocked',
                      align: 'right',
                      numeric: true,
                      accessor: (item) => (
                        <span className="text-status-success-text">{formatQuantity(item.restockedQuantity)}</span>
                      ),
                    },
                    {
                      id: 'damaged',
                      header: 'Damaged',
                      align: 'right',
                      numeric: true,
                      accessor: (item) => (
                        <span className="text-status-error-text">{formatQuantity(item.damagedQuantity)}</span>
                      ),
                    },
                    {
                      id: 'quarantined',
                      header: 'Quarantined',
                      align: 'right',
                      numeric: true,
                      accessor: (item) => (
                        <span className="text-status-warning-text">{formatQuantity(item.quarantinedQuantity)}</span>
                      ),
                    },
                    {
                      id: 'rejected',
                      header: 'Rejected',
                      align: 'right',
                      numeric: true,
                      accessor: (item) => formatQuantity(item.rejectedQuantity),
                    },
                  ]}
                  mobileCardMapper={(item) => ({
                    key: item.id,
                    title: item.skuSnapshot,
                    subtitle: `${item.productNameSnapshot} · ${item.variantNameSnapshot}`,
                    metrics: [
                      { label: 'Requested', value: formatQuantity(item.requestedQuantity), numeric: true },
                      { label: 'Approved', value: formatQuantity(item.approvedQuantity), numeric: true },
                      { label: 'Received', value: formatQuantity(item.receivedQuantity), numeric: true },
                      {
                        label: 'Restocked',
                        value: (
                          <span className="text-status-success-text">
                            {formatQuantity(item.restockedQuantity)}
                          </span>
                        ),
                        numeric: true,
                      },
                      {
                        label: 'Damaged',
                        value: (
                          <span className="text-status-error-text">
                            {formatQuantity(item.damagedQuantity)}
                          </span>
                        ),
                        numeric: true,
                      },
                      {
                        label: 'Quarantined / Rejected',
                        value: `${formatQuantity(item.quarantinedQuantity)} / ${formatQuantity(item.rejectedQuantity)}`,
                        numeric: true,
                      },
                    ],
                  })}
                />
              </Card>
            </div>
          )
        )}

        <ConfirmationDialog
          open={approveOpen}
          onClose={() => setApproveOpen(false)}
          onConfirm={async () => {
            if (req) await approveReturnMutation.mutateAsync(req.id);
          }}
          variant="primary"
          isLoading={approveReturnMutation.isPending}
          title="Approve Return Request"
          impactSummary="Approves requested quantities so warehouse staff can receive and inspect the returned items."
          confirmLabel="Approve Return"
        />

        <ConfirmationDialog
          open={rejectOpen}
          onClose={() => setRejectOpen(false)}
          onConfirm={async (reason) => {
            if (req && reason) await rejectReturnMutation.mutateAsync({ id: req.id, reason });
          }}
          variant="destructive"
          requireReason
          reasonLabel="Rejection Reason"
          isLoading={rejectReturnMutation.isPending}
          title="Reject Return Request"
          impactSummary="Rejects this internal return request and closes the workflow."
          confirmLabel="Reject Return"
        />

        <Modal
          open={inspectOpen}
          onClose={() => setInspectOpen(false)}
          isLoading={inspectMutation.isPending}
          title="Return Inspection & Disposition"
          description="Restocked + Damaged + Quarantined + Rejected must equal Received Quantity."
          size="lg"
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={inspectMutation.isPending} onClick={() => setInspectOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={!inspectionValidation.valid}
                isLoading={inspectMutation.isPending}
                onClick={() => {
                  if (detail) inspectMutation.mutate(detail);
                }}
              >
                Save Inspection
              </Button>
            </div>
          }
        >
          <div className="flex flex-col gap-4">
            {inspectMutation.isError && (
              <Alert
                tone="error"
                title="Inspection failed"
                description={normalizeApiError(inspectMutation.error).message}
              />
            )}

            {!inspectionValidation.valid && inspectionValidation.message && (
              <Alert tone="error" title="Inspection validation" description={inspectionValidation.message} />
            )}

            {detail?.items.map((item) => {
              const d = inspectDrafts[item.id] ?? defaultInspectDraft(item);
              const updateDraft = (patch: Partial<InspectionBucketDraft>) =>
                setInspectDrafts((prev) => ({ ...prev, [item.id]: { ...d, ...patch } }));
              const tracking = trackingByVariantId[item.productVariantId];
              const showBatchFields = Boolean(
                tracking && (tracking.batchTrackingEnabled || tracking.expiryTrackingEnabled)
              );
              const showSerialFields = Boolean(tracking?.serialTrackingEnabled);
              const restockedNum = Number(d.restockedQuantity || 0);
              const damagedNum = Number(d.damagedQuantity || 0);
              const quarantinedNum = Number(d.quarantinedQuantity || 0);
              const touchesInventory = restockedNum + damagedNum + quarantinedNum > 0.0001;

              return (
                <Card key={item.id} className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold">{item.skuSnapshot}</span>
                    <span className="text-xs text-ink-muted">Approved: {formatQuantity(item.approvedQuantity)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <FormField label="Received" htmlFor={`insp-rec-${item.id}`}>
                      <TextInput
                        id={`insp-rec-${item.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={d.receivedQuantity}
                        onChange={(e) => updateDraft({ receivedQuantity: e.target.value })}
                      />
                    </FormField>
                    <FormField label="Restocked" htmlFor={`insp-restock-${item.id}`}>
                      <TextInput
                        id={`insp-restock-${item.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={d.restockedQuantity}
                        onChange={(e) => updateDraft({ restockedQuantity: e.target.value })}
                      />
                    </FormField>
                    <FormField label="Damaged" htmlFor={`insp-dam-${item.id}`}>
                      <TextInput
                        id={`insp-dam-${item.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={d.damagedQuantity}
                        onChange={(e) => updateDraft({ damagedQuantity: e.target.value })}
                      />
                    </FormField>
                    <FormField label="Quarantined" htmlFor={`insp-quar-${item.id}`}>
                      <TextInput
                        id={`insp-quar-${item.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={d.quarantinedQuantity}
                        onChange={(e) => updateDraft({ quarantinedQuantity: e.target.value })}
                      />
                    </FormField>
                    <FormField label="Rejected" htmlFor={`insp-rej-${item.id}`}>
                      <TextInput
                        id={`insp-rej-${item.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={d.rejectedQuantity}
                        onChange={(e) => updateDraft({ rejectedQuantity: e.target.value })}
                      />
                    </FormField>
                  </div>
                  <FormField label="Primary Disposition" htmlFor={`insp-disp-${item.id}`}>
                    <Select
                      id={`insp-disp-${item.id}`}
                      value={d.disposition}
                      options={[
                        { value: 'RESTOCK', label: 'Restock resaleable inventory' },
                        { value: 'MIXED', label: 'Mixed disposition' },
                        { value: 'DAMAGED', label: 'Damaged (non-sellable)' },
                        { value: 'QUARANTINED', label: 'Quarantine (non-sellable)' },
                        { value: 'REJECTED', label: 'Reject return' },
                      ]}
                      onChange={(e) => updateDraft({ disposition: e.target.value })}
                    />
                  </FormField>

                  {(showBatchFields || showSerialFields) && touchesInventory && (
                    <div className="flex flex-col gap-3 border-t border-line-subtle pt-3">
                      {showBatchFields && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          {tracking?.batchTrackingEnabled && (
                            <FormField label="Batch Number" required htmlFor={`insp-batch-${item.id}`}>
                              <TextInput
                                id={`insp-batch-${item.id}`}
                                placeholder="e.g. RET-BATCH-001"
                                value={d.batchNumber}
                                onChange={(e) => updateDraft({ batchNumber: e.target.value })}
                              />
                            </FormField>
                          )}
                          <FormField label="Manufacture Date" htmlFor={`insp-mfg-${item.id}`}>
                            <TextInput
                              id={`insp-mfg-${item.id}`}
                              type="date"
                              value={d.manufactureDate}
                              onChange={(e) => updateDraft({ manufactureDate: e.target.value })}
                            />
                          </FormField>
                          {tracking?.expiryTrackingEnabled && (
                            <FormField label="Expiry Date" required htmlFor={`insp-exp-${item.id}`}>
                              <TextInput
                                id={`insp-exp-${item.id}`}
                                type="date"
                                value={d.expiryDate}
                                onChange={(e) => updateDraft({ expiryDate: e.target.value })}
                              />
                            </FormField>
                          )}
                        </div>
                      )}

                      {showSerialFields && (
                        <div className="flex flex-col gap-3">
                          {restockedNum > 0 && (
                            <FormField
                              label={`Restocked Serial Numbers (${restockedNum})`}
                              required
                              htmlFor={`insp-restock-serials-${item.id}`}
                              helperText="Enter comma- or newline-separated serial numbers returned to sellable stock."
                            >
                              <Textarea
                                id={`insp-restock-serials-${item.id}`}
                                rows={2}
                                placeholder="SN-001, SN-002"
                                value={d.restockedSerialsText}
                                onChange={(e) => updateDraft({ restockedSerialsText: e.target.value })}
                              />
                            </FormField>
                          )}
                          {damagedNum > 0 && (
                            <FormField
                              label={`Damaged Serial Numbers (${damagedNum})`}
                              required
                              htmlFor={`insp-dam-serials-${item.id}`}
                              helperText="Enter comma- or newline-separated serial numbers for damaged items."
                            >
                              <Textarea
                                id={`insp-dam-serials-${item.id}`}
                                rows={2}
                                placeholder="SN-003"
                                value={d.damagedSerialsText}
                                onChange={(e) => updateDraft({ damagedSerialsText: e.target.value })}
                              />
                            </FormField>
                          )}
                          {quarantinedNum > 0 && (
                            <FormField
                              label={`Quarantined Serial Numbers (${quarantinedNum})`}
                              required
                              htmlFor={`insp-quar-serials-${item.id}`}
                              helperText="Enter comma- or newline-separated serial numbers for quarantined items."
                            >
                              <Textarea
                                id={`insp-quar-serials-${item.id}`}
                                rows={2}
                                placeholder="SN-004"
                                value={d.quarantinedSerialsText}
                                onChange={(e) => updateDraft({ quarantinedSerialsText: e.target.value })}
                              />
                            </FormField>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}

            <FormField label="Inspection Notes" htmlFor="inspect-notes">
              <Textarea
                id="inspect-notes"
                rows={2}
                value={inspectNotes}
                onChange={(e) => setInspectNotes(e.target.value)}
              />
            </FormField>
          </div>
        </Modal>

        <Modal
          open={refundCreateOpen}
          onClose={() => setRefundCreateOpen(false)}
          isLoading={createRefundMutation.isPending}
          title="Create Refund Request"
          description="Refund totals are strictly capped by paid amounts on the Sales Order."
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={createRefundMutation.isPending} onClick={() => setRefundCreateOpen(false)}>
                Cancel
              </Button>
              <Button
                isLoading={createRefundMutation.isPending}
                onClick={() => {
                  if (detail) createRefundMutation.mutate(detail);
                }}
              >
                Create Refund
              </Button>
            </div>
          }
        >
          <div className="flex flex-col gap-3">
            <FormField label="Refund Reference" htmlFor="refund-ref">
              <TextInput
                id="refund-ref"
                value={refundReference}
                placeholder="Auto-generated if left blank"
                onChange={(e) => setRefundReference(e.target.value)}
              />
            </FormField>
            {detail?.items.map((item) => (
              <FormField
                key={item.id}
                label={`Refund Amount (${detail.returnRequest.currency}) — ${item.skuSnapshot}`}
                htmlFor={`refund-amt-${item.id}`}
              >
                <TextInput
                  id={`refund-amt-${item.id}`}
                  type="number"
                  min="0"
                  step="0.01"
                  value={refundAmountMap[item.id] ?? '0'}
                  onChange={(e) => setRefundAmountMap((prev) => ({ ...prev, [item.id]: e.target.value }))}
                />
              </FormField>
            ))}
            <FormField label="External Payment Reference" htmlFor="refund-pay-ref">
              <TextInput
                id="refund-pay-ref"
                value={refundPayRef}
                placeholder="Cash receipt / bank / mobile money reference"
                onChange={(e) => setRefundPayRef(e.target.value)}
              />
            </FormField>
            <FormField label="Notes" htmlFor="refund-notes">
              <Textarea id="refund-notes" rows={2} value={refundNotes} onChange={(e) => setRefundNotes(e.target.value)} />
            </FormField>
          </div>
        </Modal>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Returns & Refunds"
        subtitle="Internal-only return authorizations, disposition inspections, and refund tracking."
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Returns & Refunds' }]}
        className="mb-0"
        actions={
          canCreateReturn ? (
            <Button leadingIcon={Plus} onClick={() => void openCreateReturnModal()}>
              Create Return
            </Button>
          ) : undefined
        }
      />

      <Alert
        tone="info"
        title="Internal returns & manual refund tracking"
        description="Customer portal returns are deferred in v1. Refunds track external payouts (cash, bank transfer, mobile money) and remain capped at paid order amounts."
      />

      <SummaryStrip columns={4}>
        <KpiCard label="Returns Loaded" value={formatQuantity(retTotal)} />
        <KpiCard
          label="Awaiting Inspection"
          value={formatQuantity(returnsList.filter((r) => r.returnStatus === 'APPROVED').length)}
        />
        <KpiCard label="Refunds Loaded" value={formatQuantity(refTotal)} />
        <KpiCard
          label="Recorded Refunds"
          value={formatQuantity(refundsList.filter((r) => r.refundStatus === 'RECORDED').length)}
        />
      </SummaryStrip>

      <Tabs
        activeId={activeTab}
        onChange={setActiveTab}
        items={[
          ...(canViewReturns
            ? [
                {
                  id: 'returns',
                  label: `Returns (${retTotal})`,
                  content: (
                    <div className="flex flex-col gap-4">
                      <FilterBar
                        searchSlot={
                          <SearchInput
                            value={retSearch}
                            placeholder="Search return #, order #, customer..."
                            onChange={(e) => setRetSearch(e.target.value)}
                          />
                        }
                        filtersSlot={
                          <Select
                            aria-label="Filter return status"
                            value={retStatusFilter}
                            options={[
                              { value: '', label: 'All statuses' },
                              { value: 'REQUESTED', label: 'Requested' },
                              { value: 'APPROVED', label: 'Approved' },
                              { value: 'RECEIVED', label: 'Received' },
                              { value: 'INSPECTED', label: 'Inspected' },
                              { value: 'COMPLETED', label: 'Completed' },
                              { value: 'REJECTED', label: 'Rejected' },
                            ]}
                            onChange={(e) => {
                              setRetStatusFilter(e.target.value);
                              setRetPage(0);
                            }}
                          />
                        }
                        onClearAll={() => {
                          setRetStatusFilter('');
                          setRetSearch('');
                          setRetPage(0);
                        }}
                      />
                      {returnsQuery.isError && (
                        <Alert
                          tone="error"
                          title="Could not load returns"
                          description={normalizeApiError(returnsQuery.error).message}
                        />
                      )}
                      <DataTable
                        columns={returnColumns}
                        data={filteredReturns}
                        getRowKey={(row) => row.id}
                        isLoading={returnsQuery.isLoading}
                        emptyState={{
                          title: 'No return requests found',
                          description: 'Open a return against a dispatched or delivered sales order.',
                        }}
                      />
                      <Pagination
                        page={retPage}
                        size={retSize}
                        totalElements={retTotal}
                        totalPages={retTotalPages}
                        onPageChange={setRetPage}
                        onSizeChange={(next) => {
                          setRetSize(next);
                          setRetPage(0);
                        }}
                      />
                    </div>
                  ),
                },
              ]
            : []),
          ...(canViewRefunds
            ? [
                {
                  id: 'refunds',
                  label: `Refunds (${refTotal})`,
                  content: (
                    <div className="flex flex-col gap-4">
                      <FilterBar
                        searchSlot={
                          <SearchInput
                            value={refSearch}
                            placeholder="Search refund ref, return #, order #..."
                            onChange={(e) => setRefSearch(e.target.value)}
                          />
                        }
                        filtersSlot={
                          <Select
                            aria-label="Filter refund status"
                            value={refStatusFilter}
                            options={[
                              { value: '', label: 'All statuses' },
                              { value: 'PENDING', label: 'Pending' },
                              { value: 'APPROVED', label: 'Approved' },
                              { value: 'RECORDED', label: 'Recorded' },
                              { value: 'REJECTED', label: 'Rejected' },
                            ]}
                            onChange={(e) => {
                              setRefStatusFilter(e.target.value);
                              setRefPage(0);
                            }}
                          />
                        }
                        onClearAll={() => {
                          setRefStatusFilter('');
                          setRefSearch('');
                          setRefPage(0);
                        }}
                      />
                      {refundsQuery.isError && (
                        <Alert
                          tone="error"
                          title="Could not load refunds"
                          description={normalizeApiError(refundsQuery.error).message}
                        />
                      )}
                      <DataTable
                        columns={refundColumns}
                        data={filteredRefunds}
                        getRowKey={(row) => row.id}
                        isLoading={refundsQuery.isLoading}
                        emptyState={{
                          title: 'No refunds recorded',
                          description: 'Refunds are created from inspected returns.',
                        }}
                      />
                      <Pagination
                        page={refPage}
                        size={refSize}
                        totalElements={refTotal}
                        totalPages={refTotalPages}
                        onPageChange={setRefPage}
                        onSizeChange={(next) => {
                          setRefSize(next);
                          setRefPage(0);
                        }}
                      />
                    </div>
                  ),
                },
              ]
            : []),
        ]}
      />

      <Modal
        open={createRetOpen}
        onClose={() => setCreateRetOpen(false)}
        isLoading={createReturnMutation.isPending}
        title="Create Internal Return Request"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={createReturnMutation.isPending} onClick={() => setCreateRetOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!selectedOrderDetail || !returnReason.trim()}
              isLoading={createReturnMutation.isPending}
              onClick={() => createReturnMutation.mutate()}
            >
              Create Return
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          {orderOptions.length > 0 ? (
            <FormField label="Sales Order" htmlFor="ret-order-select" required>
              <Select
                id="ret-order-select"
                value={selectedOrderId}
                options={orderOptions.map((o) => ({
                  value: o.id,
                  label: `${o.orderNumber} · ${o.customerNameSnapshot}`,
                }))}
                onChange={(e) => void handleOrderSelectChange(e.target.value)}
              />
            </FormField>
          ) : (
            <FormField label="Sales Order UUID" htmlFor="ret-order-uuid" required>
              <TextInput
                id="ret-order-uuid"
                value={selectedOrderId}
                placeholder="Enter sales order UUID"
                onChange={(e) => void handleOrderSelectChange(e.target.value)}
              />
            </FormField>
          )}
          <FormField label="Return Reason" htmlFor="ret-reason" required>
            <TextInput
              id="ret-reason"
              value={returnReason}
              placeholder="Damaged packaging / customer exchange / over-shipment"
              onChange={(e) => setReturnReason(e.target.value)}
            />
          </FormField>
          <FormField label="Return Condition" htmlFor="ret-condition" required>
            <Select
              id="ret-condition"
              value={returnCondition}
              options={[
                { value: 'OTHER', label: 'Other / Pending Inspection' },
                { value: 'UNOPENED', label: 'Unopened' },
                { value: 'OPENED', label: 'Opened' },
                { value: 'DAMAGED', label: 'Damaged' },
                { value: 'DEFECTIVE', label: 'Defective' },
                { value: 'USED', label: 'Used' },
              ]}
              onChange={(e) => setReturnCondition(e.target.value)}
            />
          </FormField>
          {selectedOrderDetail?.items.map((item) => (
            <FormField
              key={item.id}
              label={`Return Qty — ${item.skuSnapshot} (Ordered: ${formatQuantity(item.orderedQuantity)})`}
              htmlFor={`ret-qty-${item.id}`}
            >
              <TextInput
                id={`ret-qty-${item.id}`}
                type="number"
                min="0"
                max={item.orderedQuantity}
                step="any"
                value={returnQtyMap[item.id] ?? '0'}
                onChange={(e) => setReturnQtyMap((prev) => ({ ...prev, [item.id]: e.target.value }))}
              />
            </FormField>
          ))}
          <FormField label="Notes" htmlFor="ret-notes">
            <Textarea id="ret-notes" rows={2} value={returnNotes} onChange={(e) => setReturnNotes(e.target.value)} />
          </FormField>
        </div>
      </Modal>

      <Modal
        open={Boolean(selectedRefundDetail)}
        onClose={() => setSelectedRefundDetail(null)}
        title={selectedRefundDetail ? `Refund ${selectedRefundDetail.refund.refundReference}` : 'Refund Detail'}
      >
        {selectedRefundDetail && (
          <div className="flex flex-col gap-3 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-muted">Order Paid Amount</span>
              <span className="font-mono font-semibold">
                {formatCurrency(selectedRefundDetail.orderPaidAmount, selectedRefundDetail.refund.currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Refund Amount</span>
              <span className="font-mono font-semibold">
                {formatCurrency(selectedRefundDetail.refund.refundAmount, selectedRefundDetail.refund.currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Remaining Refundable Cap</span>
              <span className="font-mono font-semibold">
                {formatCurrency(selectedRefundDetail.remainingRefundableAmount, selectedRefundDetail.refund.currency)}
              </span>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        open={Boolean(recordRefundDialog)}
        onClose={() => setRecordRefundDialog(null)}
        onConfirm={async () => {
          if (recordRefundDialog) await settleRefundMutation.mutateAsync(recordRefundDialog);
        }}
        variant="warning"
        isLoading={settleRefundMutation.isPending}
        title="Record Refund Settlement"
        impactSummary="Marks the refund as RECORDED after external cash, bank transfer, or mobile money payout. No automated payment gateway call occurs."
        confirmLabel="Confirm Settlement"
        extraContent={
          <FormField label="External Payout Reference" htmlFor="settle-pay-ref">
            <TextInput
              id="settle-pay-ref"
              value={settlePayRef}
              placeholder="Receipt / bank ref / mobile money ref"
              onChange={(e) => setSettlePayRef(e.target.value)}
            />
          </FormField>
        }
      />
    </div>
  );
}
