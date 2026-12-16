import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  Bell,
  Boxes,
  ClipboardList,
  PackageCheck,
  RotateCcw,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Icon } from '../../components/common/Icon';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  DataTable,
  KpiCard,
  SummaryStrip,
  type DataTableColumn,
} from '../../components/data-display';
import { Alert, EmptyState, Skeleton } from '../../components/feedback';
import { Card, ContentContainer, SectionHeader, SplitLayout } from '../../components/layout';
import { MoneyDisplay } from '../../components/domain/MoneyDisplay';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { Button } from '../../components/ui/Button';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { useHealthCheck } from '../../hooks/useHealthCheck';
import { deliveryService } from '../../services/deliveryService';
import { fulfillmentService } from '../../services/fulfillmentService';
import { inventoryService } from '../../services/inventoryService';
import { notificationService } from '../../services/notificationService';
import { procurementService } from '../../services/procurementService';
import { returnsService } from '../../services/returnsService';
import { salesService } from '../../services/salesService';
import type { SalesOrderView } from '../../types/sales';
import { formatDateTime } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    user,
    companyId,
    activeCompany,
    effectiveWarehouseId,
    selectedWarehouse,
    isZeroScopeRestricted,
    hasPermission,
    hasAnyPermission,
  } = useActiveScope();

  const healthQuery = useHealthCheck();
  const health = healthQuery.data?.data ?? null;

  const canViewOrders = hasPermission(PERMISSIONS.ORDER_VIEW);
  const canViewPo = hasPermission(PERMISSIONS.PURCHASE_ORDER_VIEW);
  const canViewInventory = hasPermission(PERMISSIONS.INVENTORY_VIEW) && !isZeroScopeRestricted;
  const canManageFulfillment = hasPermission(PERMISSIONS.FULFILLMENT_MANAGE) && !isZeroScopeRestricted;
  const canViewDelivery = hasAnyPermission([
    PERMISSIONS.DELIVERY_VIEW,
    PERMISSIONS.DELIVERY_MANAGE,
    PERMISSIONS.DELIVERY_ASSIGNED_UPDATE,
  ]);
  const canViewReturns = hasPermission(PERMISSIONS.REFUND_VIEW);
  const canViewJobs = hasPermission(PERMISSIONS.BACKGROUND_JOB_VIEW);
  const canManageNotifications = hasPermission(PERMISSIONS.NOTIFICATION_MANAGE);
  const canViewNotifications = hasPermission(PERMISSIONS.NOTIFICATION_VIEW);

  const ordersQuery = useQuery({
    queryKey: ['dashboard', 'orders', companyId, effectiveWarehouseId],
    queryFn: () =>
      salesService.listOrders({
        warehouseId: effectiveWarehouseId,
        size: 5,
      }),
    enabled: Boolean(companyId) && canViewOrders,
  });

  const pendingPoQuery = useQuery({
    queryKey: ['dashboard', 'pos-pending-approval', companyId, effectiveWarehouseId],
    queryFn: () =>
      procurementService.listPurchaseOrders({
        warehouseId: effectiveWarehouseId,
        status: 'PENDING_APPROVAL',
        size: 5,
      }),
    enabled: Boolean(companyId) && canViewPo,
  });

  const fulfillmentsQuery = useQuery({
    queryKey: ['dashboard', 'fulfillments', companyId, effectiveWarehouseId],
    queryFn: () =>
      fulfillmentService.listFulfillments({
        warehouseId: effectiveWarehouseId,
        status: 'PENDING',
        size: 5,
      }),
    enabled: Boolean(companyId) && canManageFulfillment,
  });

  const transfersQuery = useQuery({
    queryKey: ['dashboard', 'transfers-in-transit', companyId, effectiveWarehouseId],
    queryFn: () =>
      inventoryService.listTransfers({
        destinationWarehouseId: effectiveWarehouseId,
        status: 'IN_TRANSIT',
        size: 5,
      }),
    enabled: Boolean(companyId) && canViewInventory,
  });

  const balancesQuery = useQuery({
    queryKey: ['dashboard', 'balances', companyId, effectiveWarehouseId],
    queryFn: () =>
      inventoryService.listBalances({
        warehouseId: effectiveWarehouseId,
        size: 20,
      }),
    enabled: Boolean(companyId) && canViewInventory,
  });

  const returnsQuery = useQuery({
    queryKey: ['dashboard', 'returns', companyId],
    queryFn: () => returnsService.listReturns({ status: 'REQUESTED', size: 5 }),
    enabled: Boolean(companyId) && canViewReturns,
  });

  const deliveriesQuery = useQuery({
    queryKey: ['dashboard', 'deliveries', companyId, effectiveWarehouseId],
    queryFn: () =>
      deliveryService.listDeliveries({
        warehouseId: effectiveWarehouseId,
        size: 5,
      }),
    enabled: Boolean(companyId) && canViewDelivery,
  });

  const jobsSummaryQuery = useQuery({
    queryKey: ['dashboard', 'jobs-summary', companyId],
    queryFn: () => notificationService.getBackgroundJobSummary(),
    enabled: Boolean(companyId) && canViewJobs,
  });

  const adminNotifSummaryQuery = useQuery({
    queryKey: ['dashboard', 'admin-notif-summary', companyId],
    queryFn: () => notificationService.getAdminNotificationSummary(),
    enabled: Boolean(companyId) && canManageNotifications,
  });

  const myNotifQuery = useQuery({
    queryKey: ['dashboard', 'my-unread-notifs', companyId],
    queryFn: () => notificationService.listMyNotifications({ unreadOnly: true, size: 5 }),
    enabled: Boolean(companyId) && canViewNotifications,
  });

  const scopeLabel = selectedWarehouse
    ? `${selectedWarehouse.warehouseName} (${selectedWarehouse.warehouseCode})`
    : activeCompany?.companyWideLocationAccess
      ? 'All Company Locations'
      : `Assigned Scope (${activeCompany?.allowedWarehouseIds.length ?? 0} Warehouses)`;

  const zeroStockCount =
    balancesQuery.data?.items.filter((b) => b.availableQuantity <= 0).length ?? 0;

  const orderColumns: DataTableColumn<SalesOrderView>[] = [
    {
      id: 'orderNumber',
      header: 'Order #',
      accessor: (row) => (
        <Link to={`/orders/${row.id}`} className="font-medium text-brand hover:underline">
          <IdentifierChip value={row.orderNumber} />
        </Link>
      ),
    },
    {
      id: 'customer',
      header: 'Customer',
      accessor: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.customerNameSnapshot}</p>
          <p className="text-xs text-ink-muted">{row.orderSource}</p>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const badge = getStatusBadgeMeta(row.status);
        return <StatusBadge label={badge.label} tone={badge.tone} size="sm" />;
      },
    },
    {
      id: 'total',
      header: 'Total',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.totalPayableAmount} currency={row.currency} />,
    },
    {
      id: 'outstanding',
      header: 'Outstanding',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.outstandingBalance} currency={row.currency} />,
    },
  ];

  const primaryCta = hasPermission(PERMISSIONS.ORDER_CREATE)
    ? { label: 'New Sales Order', icon: ShoppingCart, to: '/orders/new' }
    : hasPermission(PERMISSIONS.FULFILLMENT_MANAGE)
      ? { label: 'Open Fulfillments', icon: PackageCheck, to: '/fulfillments' }
      : hasPermission(PERMISSIONS.GOODS_RECEIPT_CREATE)
        ? { label: 'Receive Goods', icon: ClipboardList, to: '/procurement/receipts' }
        : hasPermission(PERMISSIONS.DELIVERY_ASSIGNED_UPDATE)
          ? { label: 'My Deliveries', icon: Truck, to: '/deliveries' }
          : null;

  return (
    <ContentContainer variant="workspace">
      <PageHeader
        title="Operational Dashboard"
        subtitle={
          user && activeCompany
            ? `Welcome back, ${user.fullName} — ${activeCompany.companyName} (${scopeLabel})`
            : 'Enterprise inventory and order fulfillment operations'
        }
        badge={
          activeCompany?.roles[0] ? (
            <StatusBadge label={activeCompany.roles[0]} tone="info" />
          ) : undefined
        }
        actions={
          primaryCta ? (
            <Button leadingIcon={primaryCta.icon} onClick={() => navigate(primaryCta.to)}>
              {primaryCta.label}
            </Button>
          ) : undefined
        }
      />

      {/* Role-differentiated KPI Strip */}
      <SummaryStrip columns={4} className="mb-6">
        {canViewOrders && (
          <KpiCard
            label="Sales Orders"
            icon={ShoppingCart}
            value={ordersQuery.isLoading ? '...' : ordersQuery.data?.totalElements ?? 0}
            meta="Company/warehouse sales orders"
            onClick={() => navigate('/orders')}
          />
        )}
        {canViewPo && (
          <KpiCard
            label="POs Pending Approval"
            icon={ClipboardList}
            value={pendingPoQuery.isLoading ? '...' : pendingPoQuery.data?.totalElements ?? 0}
            meta="Submitted purchase orders"
            onClick={() => navigate('/procurement/orders')}
          />
        )}
        {canManageFulfillment && (
          <KpiCard
            label="Pending Fulfillments"
            icon={PackageCheck}
            value={fulfillmentsQuery.isLoading ? '...' : fulfillmentsQuery.data?.totalElements ?? 0}
            meta="Ready for picking & packing"
            onClick={() => navigate('/fulfillments')}
          />
        )}
        {canViewInventory && (
          <KpiCard
            label="Zero-Available SKUs"
            icon={Boxes}
            value={balancesQuery.isLoading ? '...' : zeroStockCount}
            meta="Stockouts on current balance page"
            onClick={() => navigate('/inventory/balances?stockoutOnly=true')}
          />
        )}
        {canViewInventory && (
          <KpiCard
            label="Transfers In Transit"
            icon={Truck}
            value={transfersQuery.isLoading ? '...' : transfersQuery.data?.totalElements ?? 0}
            meta="Dispatched warehouse transfers"
            onClick={() => navigate('/inventory/transfers')}
          />
        )}
        {canViewReturns && (
          <KpiCard
            label="Pending Returns"
            icon={RotateCcw}
            value={returnsQuery.isLoading ? '...' : returnsQuery.data?.totalElements ?? 0}
            meta="Awaiting return approval"
            onClick={() => navigate('/returns')}
          />
        )}
        {canViewDelivery && (
          <KpiCard
            label="Active Deliveries"
            icon={Truck}
            value={deliveriesQuery.isLoading ? '...' : deliveriesQuery.data?.totalElements ?? 0}
            meta="Deliveries in your scope"
            onClick={() => navigate('/deliveries')}
          />
        )}
        {canViewJobs && (
          <KpiCard
            label="Failed Background Jobs"
            icon={Activity}
            value={jobsSummaryQuery.isLoading ? '...' : jobsSummaryQuery.data?.failedJobs ?? 0}
            meta={`${jobsSummaryQuery.data?.retryPendingJobs ?? 0} retry pending`}
            onClick={() => navigate('/admin/monitoring')}
          />
        )}
      </SummaryStrip>

      <SplitLayout
        main={
          <div className="flex flex-col gap-6">
            {canViewOrders && (
              <Card>
                <SectionHeader
                  title="Recent Sales Orders"
                  count={ordersQuery.data?.totalElements}
                  action={
                    <Link
                      to="/orders"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      <span>View All</span>
                      <Icon icon={ArrowRight} size="xs" />
                    </Link>
                  }
                />
                {ordersQuery.isError ? (
                  <Alert
                    tone="error"
                    title="Could not load sales orders"
                    description={
                      ordersQuery.error instanceof Error
                        ? ordersQuery.error.message
                        : 'Request failed.'
                    }
                    action={
                      <Button size="sm" variant="outline" onClick={() => void ordersQuery.refetch()}>
                        Retry
                      </Button>
                    }
                  />
                ) : (
                  <DataTable
                    data={ordersQuery.data?.items ?? []}
                    columns={orderColumns}
                    getRowKey={(row) => row.id}
                    density="compact"
                    isLoading={ordersQuery.isLoading}
                    emptyState={{
                      title: 'No recent sales orders',
                      description: 'Orders created in this workspace will appear here.',
                    }}
                  />
                )}
              </Card>
            )}

            {canManageFulfillment && (
              <Card>
                <SectionHeader
                  title="Pending Warehouse Fulfillments"
                  count={fulfillmentsQuery.data?.totalElements}
                  action={
                    <Link
                      to="/fulfillments"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      <span>View Queue</span>
                      <Icon icon={ArrowRight} size="xs" />
                    </Link>
                  }
                />
                {fulfillmentsQuery.isLoading ? (
                  <Skeleton variant="table-row" rows={3} />
                ) : fulfillmentsQuery.isError ? (
                  <Alert
                    tone="error"
                    title="Could not load fulfillments"
                    description="Verify warehouse permissions and retry."
                  />
                ) : (fulfillmentsQuery.data?.items.length ?? 0) === 0 ? (
                  <EmptyState
                    title="No pending fulfillments"
                    description="Confirmed order allocations needing picking will appear here."
                  />
                ) : (
                  <ul className="divide-y divide-line-subtle list-none p-0 m-0">
                    {fulfillmentsQuery.data?.items.map((item) => {
                      const badge = getStatusBadgeMeta(item.status);
                      return (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/fulfillments/${item.id}`}
                              className="font-mono text-xs font-semibold text-brand hover:underline"
                            >
                              {item.fulfillmentNumber}
                            </Link>
                            <span className="text-xs text-ink-secondary">
                              {item.orderNumber} · {item.warehouseName}
                            </span>
                          </div>
                          <StatusBadge label={badge.label} tone={badge.tone} size="sm" />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            )}

            {/* Platform Connectivity & Currency Baseline */}
            <Card>
              <SectionHeader
                title="Platform Foundation"
                subtitle="Backend API connectivity and active company currency baseline"
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void healthQuery.refetch()}
                  >
                    Refresh Status
                  </Button>
                }
              />
              {healthQuery.isLoading && (
                <p className="text-sm text-ink-secondary">Checking backend health...</p>
              )}
              {healthQuery.isError && (
                <Alert
                  tone="error"
                  title="Backend unreachable"
                  description={
                    healthQuery.error instanceof Error
                      ? healthQuery.error.message
                      : 'Unable to query backend health.'
                  }
                />
              )}
              {health && (
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3 m-0">
                  <div className="rounded-md bg-subtle p-3">
                    <dt className="text-xs font-medium uppercase text-ink-muted">API Status</dt>
                    <dd className="mt-1 m-0">
                      <StatusBadge
                        label={health.status}
                        tone={health.status === 'UP' ? 'success' : 'warning'}
                      />
                    </dd>
                  </div>
                  <div className="rounded-md bg-subtle p-3">
                    <dt className="text-xs font-medium uppercase text-ink-muted">PostgreSQL</dt>
                    <dd className="mt-1 m-0">
                      <StatusBadge
                        label={health.databaseStatus}
                        tone={health.databaseStatus === 'UP' ? 'success' : 'danger'}
                      />
                    </dd>
                  </div>
                  <div className="rounded-md bg-subtle p-3">
                    <dt className="text-xs font-medium uppercase text-ink-muted">Default Currency</dt>
                    <dd className="mt-1 m-0 text-sm font-semibold text-ink">
                      {health.defaultCurrency}
                    </dd>
                  </div>
                </dl>
              )}
            </Card>
          </div>
        }
        aside={
          <div className="flex flex-col gap-5">
            {canViewNotifications && (
              <Card>
                <SectionHeader
                  title="Unread Notifications"
                  count={myNotifQuery.data?.totalElements}
                  action={
                    <Link to="/notifications" className="text-xs font-semibold text-brand hover:underline">
                      Inbox
                    </Link>
                  }
                />
                {myNotifQuery.isLoading ? (
                  <Skeleton variant="text" rows={3} />
                ) : (myNotifQuery.data?.items.length ?? 0) === 0 ? (
                  <p className="text-xs text-ink-muted">You have zero unread notifications.</p>
                ) : (
                  <ul className="flex flex-col gap-2.5 list-none p-0 m-0">
                    {myNotifQuery.data?.items.map((notif) => (
                      <li
                        key={notif.id}
                        className="rounded-md border border-line-subtle bg-subtle/60 p-2.5"
                      >
                        <div className="flex items-start gap-2">
                          <Icon icon={Bell} size="xs" className="mt-0.5 shrink-0 text-brand" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-ink">
                              {notif.subject}
                            </p>
                            <p className="text-[11px] text-ink-muted">
                              {formatDateTime(notif.createdAt)}
                            </p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )}

            {(canViewJobs || canManageNotifications) && (
              <Card>
                <SectionHeader
                  title="System & Outbox Health"
                  action={
                    <Link to="/admin/monitoring" className="text-xs font-semibold text-brand hover:underline">
                      Monitor
                    </Link>
                  }
                />
                <dl className="flex flex-col gap-2 text-xs m-0">
                  {canViewJobs && (
                    <>
                      <div className="flex items-center justify-between">
                        <dt className="text-ink-muted">Pending / Retry Jobs</dt>
                        <dd className="m-0 font-semibold tabular-nums">
                          {(jobsSummaryQuery.data?.pendingJobs ?? 0) +
                            (jobsSummaryQuery.data?.retryPendingJobs ?? 0)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-ink-muted">Failed Jobs</dt>
                        <dd className="m-0 font-semibold tabular-nums text-status-error-text">
                          {jobsSummaryQuery.data?.failedJobs ?? 0}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-ink-muted">Outbox Delay</dt>
                        <dd className="m-0 font-semibold tabular-nums">
                          {jobsSummaryQuery.data?.outboxDelaySeconds ?? 0}s
                        </dd>
                      </div>
                    </>
                  )}
                  {canManageNotifications && (
                    <div className="flex items-center justify-between border-t border-line-subtle pt-2">
                      <dt className="text-ink-muted">Failed Delivery Attempts</dt>
                      <dd className="m-0 font-semibold tabular-nums">
                        {adminNotifSummaryQuery.data?.recentFailedDeliveryAttempts ?? 0}
                      </dd>
                    </div>
                  )}
                </dl>
              </Card>
            )}
          </div>
        }
      />
    </ContentContainer>
  );
}

