import type { TimelineEntry } from '../../components/data-display/KpiAndMeta';
import type { ErrorStateKind } from '../../components/feedback/ErrorState';
import type { StepStatus, WorkflowStep } from '../../components/feedback/WorkflowStepper';
import { normalizeApiError } from '../../services/apiClient';
import type { LinkedCustomerAddressView } from '../..//types/auth';
import type { CustomerShipmentTrackingView } from '../../types/portal';
import type { SalesOrderDetailView } from '../../types/sales';
import { formatDateTime } from '../../utils/formatters';

export const ACTIVE_PORTAL_ORDER_STATUSES = new Set([
  'DRAFT',
  'PENDING_CONFIRMATION',
  'CONFIRMED',
  'PROCESSING',
  'PARTIALLY_DISPATCHED',
  'DISPATCHED',
]);

export const IN_TRANSIT_PORTAL_ORDER_STATUSES = new Set([
  'CONFIRMED',
  'PROCESSING',
  'PARTIALLY_DISPATCHED',
  'DISPATCHED',
]);

const PRE_DISPATCH_PORTAL_CANCELLABLE = new Set([
  'DRAFT',
  'PENDING_CONFIRMATION',
  'CONFIRMED',
  'PROCESSING',
]);

const CONFIRMABLE_PORTAL_STATUSES = new Set(['DRAFT', 'PENDING_CONFIRMATION']);

export function isPortalOrderCancellable(status?: string | null): boolean {
  return Boolean(status && PRE_DISPATCH_PORTAL_CANCELLABLE.has(status));
}

export function isPortalOrderConfirmable(status?: string | null): boolean {
  return Boolean(status && CONFIRMABLE_PORTAL_STATUSES.has(status));
}

export function formatReservationNotice(
  status?: string | null,
  reservationExpiresAt?: string | null
): string | undefined {
  if (status !== 'CONFIRMED' || !reservationExpiresAt) {
    return undefined;
  }
  const expiresMs = new Date(reservationExpiresAt).getTime();
  if (Number.isNaN(expiresMs)) {
    return undefined;
  }
  const diffMs = expiresMs - Date.now();
  if (diffMs <= 0) {
    return `Reservation expired on ${formatDateTime(reservationExpiresAt)}`;
  }
  const totalMinutes = Math.ceil(diffMs / 60_000);
  if (totalMinutes < 60) {
    return `Stock reservation expires in ${totalMinutes}m (${formatDateTime(reservationExpiresAt)})`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `Stock reservation expires in ${hours}h ${mins}m (${formatDateTime(reservationExpiresAt)})`;
}

export function formatLinkedAddress(address: LinkedCustomerAddressView): string {
  return [
    address.street,
    address.subCity,
    address.city,
    address.region,
    address.country,
  ]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(', ');
}

export function resolvePortalErrorKind(error: unknown): ErrorStateKind {
  const normalized = normalizeApiError(error);
  if (normalized.status === 403) return 'forbidden';
  if (normalized.status === 404) return 'not-found';
  if (normalized.status === 0 || normalized.code === 'NETWORK_ERROR') return 'network';
  return 'server';
}

const STATUS_HISTORY_LABELS: Record<string, string> = {
  DRAFT: 'Order Draft Created',
  PENDING_CONFIRMATION: 'Submitted for Confirmation',
  CONFIRMED: 'Order Confirmed',
  PROCESSING: 'Preparing Fulfillment',
  PARTIALLY_DISPATCHED: 'Partially Dispatched',
  DISPATCHED: 'Dispatched',
  DELIVERED: 'Delivered',
  CANCELLED: 'Order Cancelled',
  EXPIRED: 'Reservation Expired',
};

const STATUS_HISTORY_TONES: Record<string, TimelineEntry['tone']> = {
  CONFIRMED: 'brand',
  PROCESSING: 'brand',
  PARTIALLY_DISPATCHED: 'brand',
  DISPATCHED: 'success',
  DELIVERED: 'success',
  CANCELLED: 'error',
  EXPIRED: 'error',
  DRAFT: 'neutral',
  PENDING_CONFIRMATION: 'warning',
};

export function buildPortalOrderHistoryEntries(order: SalesOrderDetailView): TimelineEntry[] {
  return order.statusHistory.map((item) => {
    const isCustomerSafeReason =
      item.actorType === 'CUSTOMER_PORTAL' || item.toStatus === 'EXPIRED';
    return {
      id: item.id,
      title: STATUS_HISTORY_LABELS[item.toStatus] ?? item.toStatus.replace(/_/g, ' '),
      timestamp: formatDateTime(item.occurredAt),
      note: isCustomerSafeReason ? (item.reason ?? undefined) : undefined,
      tone: STATUS_HISTORY_TONES[item.toStatus] ?? 'brand',
    };
  });
}

export function buildPortalShipmentSteps(shipment: CustomerShipmentTrackingView): WorkflowStep[] {
  const status = shipment.deliveryStatus;

  const isFailed = status === 'FAILED' || status === 'RETURNED_TO_SENDER';
  const stageIndex: Record<string, number> = {
    PENDING: 0,
    ASSIGNED: 1,
    READY_FOR_DELIVERY: 1,
    IN_TRANSIT: 2,
    OUT_FOR_DELIVERY: 3,
    ATTEMPTED: 3,
    DELIVERED: 4,
    FAILED: 3,
    RETURNED_TO_SENDER: 3,
  };

  const currentIdx = stageIndex[status] ?? 0;

  const stages = [
    { id: 'pending', label: 'Scheduled / Pending' },
    { id: 'ready', label: 'Prepared for Dispatch' },
    { id: 'in_transit', label: 'In Transit' },
    {
      id: 'out_for_delivery',
      label:
        status === 'ATTEMPTED'
          ? 'Delivery Attempted'
          : isFailed
            ? status === 'RETURNED_TO_SENDER'
              ? 'Returned to Seller'
              : 'Delivery Failed'
            : 'Out for Delivery',
    },
    { id: 'delivered', label: 'Delivered' },
  ];

  return stages.map((stage, idx) => {
    let stepStatus: StepStatus = 'upcoming';
    if (isFailed && idx === 3) {
      stepStatus = 'failed';
    } else if (status === 'DELIVERED') {
      stepStatus = 'completed';
    } else if (idx < currentIdx) {
      stepStatus = 'completed';
    } else if (idx === currentIdx) {
      stepStatus = 'current';
    }

    return {
      id: stage.id,
      label: stage.label,
      status: stepStatus,
    };
  });
}

export function buildLinkedScopeKey(
  linkedCompanies: Array<{ companyId: string; customerId: string }>
): string {
  if (linkedCompanies.length === 0) {
    return 'none';
  }
  return [...linkedCompanies]
    .map((c) => `${c.companyId}:${c.customerId}`)
    .sort()
    .join('|');
}

