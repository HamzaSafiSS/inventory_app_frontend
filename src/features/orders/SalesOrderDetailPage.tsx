import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, PackageCheck, RotateCcw, Send, XCircle } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, Timeline, type DataTableColumn } from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { MoneyDisplay } from '../../components/domain/MoneyDisplay';
import { OrderStatusSummary } from '../../components/domain/OrderStatusSummary';
import { Alert, ErrorState, Skeleton, useToast } from '../../components/feedback';
import { Card, ContentContainer, SplitLayout } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { ConfirmationDialog } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { fulfillmentService } from '../../services/fulfillmentService';
import { salesService } from '../../services/salesService';
import type { SalesOrderItemView } from '../../types/sales';
import { formatDateTime, formatQuantity } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

const PRE_DISPATCH_STATUSES = new Set(['DRAFT', 'PENDING_CONFIRMATION', 'CONFIRMED']);

export function SalesOrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { companyId, hasPermission } = useActiveScope();

  const canCreateOrder = hasPermission(PERMISSIONS.ORDER_CREATE);
  const canConfirmOrder = hasPermission(PERMISSIONS.ORDER_CONFIRM);
  const canCancelOrder = hasPermission(PERMISSIONS.ORDER_CANCEL);
  const canManageFulfillment = hasPermission(PERMISSIONS.FULFILLMENT_MANAGE);
  const canCreateReturn = hasPermission(PERMISSIONS.REFUND_CREATE);

  const [tab, setTab] = useState('items');
  const [cancelOpen, setCancelOpen] = useState(false);

  const orderQuery = useQuery({
    queryKey: ['orders', 'detail', companyId, orderId],
    queryFn: () => salesService.getOrder(orderId!),
    enabled: Boolean(companyId) && Boolean(orderId),
  });

  const allocationsQuery = useQuery({
    queryKey: ['orders', 'payments', companyId, orderId],
    queryFn: () => salesService.listOrderAllocations(orderId!),
    enabled: Boolean(companyId) && Boolean(orderId) && tab === 'payments',
  });

  const actionMutation = useMutation({
    mutationFn: ({ action, reason }: { action: 'submit' | 'confirm' | 'cancel'; reason?: string }) => {
      if (action === 'submit') return salesService.submitOrder(orderId!);
      if (action === 'confirm') return salesService.confirmOrder(orderId!);
      return salesService.cancelOrder(orderId!, reason ?? 'Cancelled');
    },
    onSuccess: (updated) => {
      pushToast({ tone: 'success', title: `Order ${updated.status}` });
      setCancelOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Order action failed', message: normalizeApiError(err).message }),
  });

  const createFulfillmentMutation = useMutation({
    mutationFn: ({ salesOrderId, warehouseId }: { salesOrderId: string; warehouseId: string }) =>
      fulfillmentService.createFulfillment({ salesOrderId, warehouseId }),
    onSuccess: (created) => {
      pushToast({
        tone: 'success',
        title: 'Fulfillment task created',
        message: created.fulfillment.fulfillmentNumber,
      });
      navigate(`/fulfillments/${created.fulfillment.id}`);
    },
    onError: (err) =>
      pushToast({
        tone: 'error',
        title: 'Could not create fulfillment',
        message: normalizeApiError(err).message,
      }),
  });

  if (orderQuery.isLoading) {
    return (
      <ContentContainer variant="workspace">
        <Skeleton variant="card" rows={2} />
      </ContentContainer>
    );
  }

  if (orderQuery.isError || !orderQuery.data) {
    return (
      <ContentContainer variant="workspace">
        <ErrorState
          kind="not-found"
          title="Order not found"
          description={orderQuery.error ? normalizeApiError(orderQuery.error).message : 'Unavailable.'}
          action={
            <Button variant="outline" onClick={() => navigate('/orders')}>
              Back to Sales Orders
            </Button>
          }
        />
      </ContentContainer>
    );
  }

  const order = orderQuery.data;
  const badge = getStatusBadgeMeta(order.status);
  const canCancelHere = canCancelOrder && PRE_DISPATCH_STATUSES.has(order.status);
  const defaultWarehouseId =
    order.primaryWarehouseId ?? order.items.find((i) => i.warehouseId)?.warehouseId ?? null;

  const itemColumns: DataTableColumn<SalesOrderItemView>[] = [
    { id: 'sku', header: 'SKU', accessor: (row) => <IdentifierChip value={row.skuSnapshot} /> },
    {
      id: 'name',
      header: 'Product & Variant',
      accessor: (row) => `${row.productNameSnapshot} · ${row.variantNameSnapshot}`,
    },
    {
      id: 'ordered',
      header: 'Ordered',
      align: 'right',
      numeric: true,
      accessor: (row) => formatQuantity(row.orderedQuantity),
    },
    {
      id: 'dispatched',
      header: 'Dispatched',
      align: 'right',
      numeric: true,
      accessor: (row) => formatQuantity(row.dispatchedQuantity),
    },
    {
      id: 'delivered',
      header: 'Delivered',
      align: 'right',
      numeric: true,
      accessor: (row) => formatQuantity(row.deliveredQuantity),
    },
    {
      id: 'total',
      header: 'Line Net',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.lineNetAmount} currency={order.currency} />,
    },
  ];

  return (
    <ContentContainer variant="workspace">
      <PageHeader
        title={`Order ${order.orderNumber}`}
        subtitle={`Customer: ${order.customerNameSnapshot} · Channel: ${order.orderSource}`}
        breadcrumbs={[
          { label: 'Overview', to: '/' },
          { label: 'Sales Orders', to: '/orders' },
          { label: order.orderNumber },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            {order.status === 'DRAFT' && canCreateOrder && (
              <Button
                variant="outline"
                leadingIcon={Send}
                isLoading={actionMutation.isPending}
                onClick={() => actionMutation.mutate({ action: 'submit' })}
              >
                Submit Order
              </Button>
            )}
            {(order.status === 'DRAFT' || order.status === 'PENDING_CONFIRMATION') &&
              canConfirmOrder && (
                <Button
                  leadingIcon={Check}
                  isLoading={actionMutation.isPending}
                  onClick={() => actionMutation.mutate({ action: 'confirm' })}
                >
                  Confirm &amp; Reserve Stock
                </Button>
              )}
            {order.status === 'CONFIRMED' && canManageFulfillment && defaultWarehouseId && (
              <Button
                leadingIcon={PackageCheck}
                isLoading={createFulfillmentMutation.isPending}
                onClick={() =>
                  createFulfillmentMutation.mutate({
                    salesOrderId: order.id,
                    warehouseId: defaultWarehouseId,
                  })
                }
              >
                Create Fulfillment
              </Button>
            )}
            {(order.status === 'PARTIALLY_DISPATCHED' ||
              order.status === 'DISPATCHED' ||
              order.status === 'DELIVERED') &&
              canCreateReturn && (
              <Button
                variant="outline"
                leadingIcon={RotateCcw}
                onClick={() => navigate(`/returns?salesOrderId=${order.id}`)}
              >
                Create Return
              </Button>
            )}
            {canCancelHere && (
              <Button
                variant="destructive-outline"
                leadingIcon={XCircle}
                onClick={() => setCancelOpen(true)}
              >
                Cancel Order
              </Button>
            )}
          </div>
        }
      />

      <SplitLayout
        main={
          <Tabs
            activeId={tab}
            onChange={setTab}
            items={[
              {
                id: 'items',
                label: 'Order Items & Progress',
                count: order.items.length,
                content: (
                  <DataTable
                    data={order.items}
                    columns={itemColumns}
                    getRowKey={(row) => row.id}
                  />
                ),
              },
              {
                id: 'payments',
                label: 'Payment Allocations',
                content: allocationsQuery.isError ? (
                  <Alert
                    tone="error"
                    title="Could not load payment allocations"
                    description={normalizeApiError(allocationsQuery.error).message}
                  />
                ) : (
                  <Card>
                    {(allocationsQuery.data?.length ?? 0) === 0 ? (
                      <p className="text-sm text-ink-muted">No payments allocated to this order yet.</p>
                    ) : (
                      <ul className="divide-y divide-line-subtle list-none p-0 m-0 text-xs">
                        {allocationsQuery.data?.map((alloc) => (
                          <li key={alloc.id} className="py-2 flex items-center justify-between">
                            <span>{formatDateTime(alloc.allocatedAt)}</span>
                            <MoneyDisplay amount={alloc.allocatedAmount} currency={alloc.currency} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                ),
              },
              {
                id: 'history',
                label: 'Status History',
                count: order.statusHistory.length,
                content: (
                  <Card>
                    <Timeline
                      entries={order.statusHistory.map((h) => ({
                        id: h.id,
                        title: h.toStatus,
                        timestamp: formatDateTime(h.occurredAt),
                        note: h.reason ?? undefined,
                      }))}
                    />
                  </Card>
                ),
              },
            ]}
          />
        }
        aside={
          <OrderStatusSummary
            orderNumber={order.orderNumber}
            statusLabel={badge.label}
            statusTone={badge.tone}
            sourceLabel={order.orderSource}
            totalPayable={order.totalPayableAmount}
            paidAmount={order.paidAmount}
            outstandingBalance={order.outstandingBalance}
            currency={order.currency}
            reservationNotice={
              order.reservationExpiresAt
                ? `Reservation expires at ${formatDateTime(order.reservationExpiresAt)}`
                : undefined
            }
          />
        }
      />

      <ConfirmationDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel Pre-Dispatch Order"
        impactSummary={`Cancel ${order.orderNumber} and release any active stock reservation?`}
        variant="destructive"
        requireReason
        reasonLabel="Cancellation Reason"
        confirmLabel="Cancel Order"
        isLoading={actionMutation.isPending}
        onConfirm={async (reason) => {
          await actionMutation.mutateAsync({ action: 'cancel', reason: reason ?? 'Cancelled' });
        }}
      />
    </ContentContainer>
  );
}
