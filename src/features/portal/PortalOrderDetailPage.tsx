import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, RefreshCw, Truck, XCircle } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, InfoList, Timeline, type DataTableColumn } from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { MoneyDisplay } from '../../components/domain/MoneyDisplay';
import { OrderStatusSummary } from '../../components/domain/OrderStatusSummary';
import { Alert, ErrorState, InlineNotice, Skeleton, useToast } from '../../components/feedback';
import { Card, DetailPanel, SplitLayout } from '../../components/layout';
import { ConfirmationDialog } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { FormLabel } from '../../components/ui/FormField';
import { Textarea } from '../../components/ui/Textarea';
import { normalizeApiError } from '../../services/apiClient';
import { portalService } from '../../services/portalService';
import type { SalesOrderItemView } from '../../types/sales';
import { formatDateTime, formatQuantity } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';
import { usePortalAuth } from '../authentication/PortalAuthContext';
import {
  buildLinkedScopeKey,
  buildPortalOrderHistoryEntries,
  formatReservationNotice,
  isPortalOrderCancellable,
  isPortalOrderConfirmable,
  resolvePortalErrorKind,
} from './portalUtils';

export function PortalOrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { account, linkedCompanies } = usePortalAuth();

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [actionError, setActionError] = useState<{
    title: string;
    message: string;
    correlationId?: string;
  } | null>(null);

  const linkedScopeKey = buildLinkedScopeKey(linkedCompanies);

  const orderQuery = useQuery({
    queryKey: ['portal', 'orders', 'detail', account?.id, linkedScopeKey, orderId],
    queryFn: () => portalService.getPortalOrder(orderId!),
    enabled: Boolean(account?.id) && Boolean(orderId),
  });

  const confirmMutation = useMutation({
    mutationFn: () => portalService.confirmPortalOrder(orderId!),
    onSuccess: (updated) => {
      setActionError(null);
      pushToast({
        tone: 'success',
        title: `Order ${updated.orderNumber} confirmed`,
        message: 'Inventory stock has been reserved for your order.',
      });
      void queryClient.invalidateQueries({ queryKey: ['portal', 'orders'] });
    },
    onError: (err) => {
      const normalized = normalizeApiError(err);
      setActionError({
        title: 'Could not confirm order',
        message: normalized.message,
        correlationId: normalized.correlationId,
      });
      pushToast({
        tone: 'error',
        title: 'Could not confirm order',
        message: normalized.message,
      });
      if (normalized.status === 409) {
        void queryClient.invalidateQueries({ queryKey: ['portal', 'orders'] });
      }
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (reason?: string) => portalService.cancelPortalOrder(orderId!, reason),
    onSuccess: (updated) => {
      setActionError(null);
      setCancelOpen(false);
      setCancelReason('');
      pushToast({
        tone: 'success',
        title: `Order ${updated.orderNumber} cancelled`,
      });
      void queryClient.invalidateQueries({ queryKey: ['portal', 'orders'] });
    },
    onError: (err) => {
      const normalized = normalizeApiError(err);
      setCancelOpen(false);
      setActionError({
        title: 'Could not cancel order',
        message: normalized.message,
        correlationId: normalized.correlationId,
      });
      pushToast({
        tone: 'error',
        title: 'Could not cancel order',
        message: normalized.message,
      });
      if (normalized.status === 409) {
        void queryClient.invalidateQueries({ queryKey: ['portal', 'orders'] });
      }
    },
  });

  if (orderQuery.isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton variant="card" rows={3} />
        <Skeleton variant="card" rows={4} />
      </div>
    );
  }

  if (orderQuery.isError || !orderQuery.data) {
    const err = orderQuery.error;
    const normalized = err ? normalizeApiError(err) : null;
    const kind = err ? resolvePortalErrorKind(err) : 'not-found';
    return (
      <ErrorState
        kind={kind}
        headingAs="h1"
        title={
          kind === 'forbidden'
            ? 'Order Access Restricted'
            : kind === 'not-found'
              ? 'Order Not Found'
              : 'Could Not Load Order'
        }
        description={
          kind === 'forbidden'
            ? 'You do not have permission to view this order. Customer portal accounts may only access their own linked orders.'
            : normalized?.message ?? 'The requested order could not be loaded.'
        }
        correlationId={normalized?.correlationId}
        onRetry={kind === 'server' || kind === 'network' ? () => void orderQuery.refetch() : undefined}
        action={
          <Button variant="outline" onClick={() => navigate('/portal/orders')}>
            Back to My Orders
          </Button>
        }
      />
    );
  }

  const order = orderQuery.data;
  const badge = getStatusBadgeMeta(order.status);
  const sellerCompany = linkedCompanies.find((c) => c.companyId === order.companyId);
  const reservationNotice = formatReservationNotice(order.status, order.reservationExpiresAt);
  const canConfirm = isPortalOrderConfirmable(order.status);
  const canCancel = isPortalOrderCancellable(order.status);
  const isPostDispatch =
    order.status === 'PARTIALLY_DISPATCHED' ||
    order.status === 'DISPATCHED' ||
    order.status === 'DELIVERED';
  const isCustomerCreatedOrder = order.orderSource === 'CUSTOMER_PORTAL';
  const cancelEvent = order.statusHistory.find((h) => h.toStatus === 'CANCELLED');
  const isCustomerSafeCancellationReason =
    Boolean(order.cancellationReason) &&
    (cancelEvent ? cancelEvent.actorType === 'CUSTOMER_PORTAL' : isCustomerCreatedOrder);

  const itemColumns: DataTableColumn<SalesOrderItemView>[] = [
    {
      id: 'sku',
      header: 'SKU & Variant ID',
      accessor: (row) => (
        <div className="flex flex-col gap-1">
          <IdentifierChip value={row.skuSnapshot} />
          <IdentifierChip label="Variant" value={row.productVariantId} copyable />
        </div>
      ),
    },
    {
      id: 'product',
      header: 'Product & Variant',
      accessor: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-ink">{row.productNameSnapshot}</span>
          <span className="text-xs text-ink-muted">{row.variantNameSnapshot}</span>
        </div>
      ),
    },
    {
      id: 'ordered',
      header: 'Ordered',
      align: 'right',
      numeric: true,
      accessor: (row) => formatQuantity(row.orderedQuantity),
    },
    {
      id: 'fulfilled',
      header: 'Dispatched / Delivered',
      align: 'right',
      numeric: true,
      accessor: (row) =>
        `${formatQuantity(row.dispatchedQuantity)} / ${formatQuantity(row.deliveredQuantity)}`,
    },
    {
      id: 'unitPrice',
      header: 'Unit Price',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.unitPrice} currency={order.currency} />,
    },
    {
      id: 'lineNet',
      header: 'Line Total',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.lineNetAmount} currency={order.currency} />,
    },
  ];

  const historyEntries = buildPortalOrderHistoryEntries(order);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={`Order ${order.orderNumber}`}
        subtitle={`${sellerCompany ? `${sellerCompany.companyName} · ` : ''}Customer: ${order.customerNameSnapshot} · Placed ${formatDateTime(order.createdAt)}`}
        breadcrumbs={[
          { label: 'Overview', to: '/portal' },
          { label: 'My Orders', to: '/portal/orders' },
          { label: order.orderNumber },
        ]}
        badge={<StatusBadge label={badge.label} tone={badge.tone} />}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              leadingIcon={Truck}
              onClick={() => navigate(`/portal/orders/${order.id}/tracking`)}
            >
              Track Delivery
            </Button>
            {order.items.length > 0 && (
              <Button
                variant="outline"
                leadingIcon={RefreshCw}
                onClick={() => navigate(`/portal/orders/new?reorderFrom=${order.id}`)}
              >
                Reorder Items
              </Button>
            )}
            {canConfirm && (
              <Button
                leadingIcon={Check}
                isLoading={confirmMutation.isPending}
                onClick={() => {
                  setActionError(null);
                  confirmMutation.mutate();
                }}
              >
                Confirm Order
              </Button>
            )}
            {canCancel && (
              <Button
                variant="destructive-outline"
                leadingIcon={XCircle}
                onClick={() => {
                  setActionError(null);
                  setCancelOpen(true);
                }}
              >
                Cancel Order
              </Button>
            )}
          </div>
        }
      />

      {actionError && (
        <Alert
          tone="error"
          title={actionError.title}
          description={actionError.message}
          correlationId={actionError.correlationId}
          onDismiss={() => setActionError(null)}
        />
      )}

      {reservationNotice && <InlineNotice tone="warning">{reservationNotice}</InlineNotice>}

      <SplitLayout
        main={
          <>
            <Card className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink">Order Items</h2>
                <span className="text-xs text-ink-muted">{order.items.length} line(s)</span>
              </div>
              <DataTable
                data={order.items}
                columns={itemColumns}
                getRowKey={(row) => row.id}
                mobileCardMapper={(row) => ({
                  key: row.id,
                  title: `${row.productNameSnapshot} · ${row.variantNameSnapshot}`,
                  subtitle: <IdentifierChip value={row.skuSnapshot} />,
                  metrics: [
                    { label: 'Ordered', value: formatQuantity(row.orderedQuantity), numeric: true },
                    {
                      label: 'Dispatched / Delivered',
                      value: `${formatQuantity(row.dispatchedQuantity)} / ${formatQuantity(row.deliveredQuantity)}`,
                      numeric: true,
                    },
                    {
                      label: 'Unit Price',
                      value: <MoneyDisplay amount={row.unitPrice} currency={order.currency} />,
                      numeric: true,
                    },
                    {
                      label: 'Line Total',
                      value: <MoneyDisplay amount={row.lineNetAmount} currency={order.currency} />,
                      numeric: true,
                    },
                  ],
                  details:
                    isCustomerCreatedOrder && row.notes ? `Note: ${row.notes}` : undefined,
                })}
              />
            </Card>

            <Card className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-ink">Delivery &amp; Fulfillment Summary</h2>
                <Button
                  size="sm"
                  variant="outline"
                  leadingIcon={Truck}
                  onClick={() => navigate(`/portal/orders/${order.id}/tracking`)}
                >
                  Open Tracking Timeline
                </Button>
              </div>
              <InfoList
                items={[
                  {
                    label: 'Delivery Address',
                    value: order.deliveryAddressSnapshot ?? 'No specific address selected',
                  },
                  {
                    label: 'Current Order Status',
                    value: <StatusBadge label={badge.label} tone={badge.tone} />,
                  },
                  {
                    label: 'Submitted At',
                    value: order.submittedAt ? formatDateTime(order.submittedAt) : 'Not yet submitted',
                  },
                  {
                    label: 'Confirmed At',
                    value: order.confirmedAt ? formatDateTime(order.confirmedAt) : 'Pending confirmation',
                  },
                ]}
              />
              {isCustomerCreatedOrder && order.notes && (
                <div className="rounded-md bg-subtle p-3 text-xs text-ink-secondary">
                  <strong className="text-ink">Order Notes:</strong> {order.notes}
                </div>
              )}
              {order.status === 'CANCELLED' && (
                <InlineNotice tone="error">
                  {isCustomerSafeCancellationReason
                    ? `Cancellation reason: ${order.cancellationReason}`
                    : 'This order has been cancelled.'}
                </InlineNotice>
              )}
            </Card>

            <Card className="flex flex-col gap-3">
              <h2 className="text-base font-semibold text-ink">Order Status History</h2>
              {historyEntries.length === 0 ? (
                <p className="m-0 text-sm text-ink-muted">No status transitions recorded yet.</p>
              ) : (
                <Timeline entries={historyEntries} hideActor />
              )}
            </Card>
          </>
        }
        aside={
          <div className="flex flex-col gap-4 lg:sticky lg:top-[88px]">
            <OrderStatusSummary
              variant="portal"
              orderNumber={order.orderNumber}
              statusLabel={badge.label}
              statusTone={badge.tone}
              companyName={sellerCompany?.companyName ?? order.customerNameSnapshot}
              totalPayable={order.totalPayableAmount}
              paidAmount={order.paidAmount}
              outstandingBalance={order.outstandingBalance}
              currency={order.currency}
              reservationNotice={reservationNotice}
            />

            <DetailPanel title="Approved Pricing Breakdown" sticky={false}>
              <InfoList
                columns={1}
                items={[
                  {
                    label: 'Subtotal',
                    numeric: true,
                    value: <MoneyDisplay amount={order.subtotalAmount} currency={order.currency} />,
                  },
                  {
                    label: 'Item Discounts',
                    numeric: true,
                    value: (
                      <MoneyDisplay amount={order.itemDiscountTotal} currency={order.currency} />
                    ),
                  },
                  {
                    label: 'Order Discount',
                    numeric: true,
                    value: (
                      <MoneyDisplay amount={order.orderDiscountAmount} currency={order.currency} />
                    ),
                  },
                  {
                    label: 'Shipping Charge',
                    numeric: true,
                    value: <MoneyDisplay amount={order.shippingCharge} currency={order.currency} />,
                  },
                  {
                    label: order.taxExempt
                      ? 'Tax (Exempt)'
                      : `Tax (${order.taxLabelSnapshot ?? 'VAT'} ${order.taxRatePercentSnapshot}%)`,
                    numeric: true,
                    value: <MoneyDisplay amount={order.taxAmount} currency={order.currency} />,
                  },
                ]}
              />
              <InlineNotice tone="info">
                Displays order-level payment totals. Itemized payment transaction receipts are not
                available in the v1 customer portal.
              </InlineNotice>
              {isPostDispatch && (
                <InlineNotice tone="info">
                  Orders that have already been dispatched or delivered cannot be cancelled online.
                  Contact your seller representative for assistance.
                </InlineNotice>
              )}
            </DetailPanel>
          </div>
        }
      />

      <ConfirmationDialog
        open={cancelOpen}
        onClose={() => {
          if (!cancelMutation.isPending) {
            setCancelOpen(false);
            setCancelReason('');
          }
        }}
        onConfirm={() => cancelMutation.mutate(cancelReason.trim() || undefined)}
        title={`Cancel order ${order.orderNumber}?`}
        impactSummary="Cancelling this order releases any active inventory reservation held for it. This action cannot be undone."
        confirmLabel="Cancel Order"
        cancelLabel="Keep Order"
        variant="destructive"
        isLoading={cancelMutation.isPending}
        extraContent={
          <div className="flex flex-col gap-1.5">
            <FormLabel htmlFor="portal-cancel-reason">Cancellation Reason (Optional)</FormLabel>
            <Textarea
              id="portal-cancel-reason"
              placeholder="Optional reason for cancelling this order..."
              value={cancelReason}
              disabled={cancelMutation.isPending}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </div>
        }
      />
    </div>
  );
}

