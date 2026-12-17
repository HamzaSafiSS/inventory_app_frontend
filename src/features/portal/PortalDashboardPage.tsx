import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Building2,
  ClipboardList,
  MapPin,
  PackageCheck,
  PlusCircle,
  SlidersHorizontal,
  Truck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { KpiCard, SummaryStrip } from '../../components/data-display/KpiAndMeta';
import { OrderStatusSummary } from '../../components/domain/OrderStatusSummary';
import { Alert, EmptyState, InlineNotice, Skeleton, useToast } from '../../components/feedback';
import { Card, ResponsiveGrid, SectionHeader, SplitLayout } from '../../components/layout';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { normalizeApiError } from '../../services/apiClient';
import { portalService } from '../../services/portalService';
import { formatDateTime } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';
import { usePortalAuth } from '../authentication/PortalAuthContext';
import {
  ACTIVE_PORTAL_ORDER_STATUSES,
  IN_TRANSIT_PORTAL_ORDER_STATUSES,
  buildLinkedScopeKey,
  formatReservationNotice,
} from './portalUtils';

export function PortalDashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { account, linkedCompanies, selectedCompanyId, selectLinkedCompany } = usePortalAuth();

  const primaryCompany = linkedCompanies[0] ?? null;
  const activeCompany =
    linkedCompanies.find((c) => c.companyId === selectedCompanyId) ?? primaryCompany;
  const linkedScopeKey = buildLinkedScopeKey(linkedCompanies);

  const ordersQuery = useQuery({
    queryKey: ['portal', 'orders', 'dashboard', account?.id, linkedScopeKey],
    queryFn: () => portalService.listPortalOrders({ page: 0, size: 6, sort: 'createdAt,desc' }),
    enabled: Boolean(account?.id),
  });

  const notificationsQuery = useQuery({
    queryKey: ['portal', 'notifications', 'dashboard', account?.id, linkedScopeKey],
    queryFn: () => portalService.listPortalNotifications({ page: 0, size: 3 }),
    enabled: Boolean(account?.id),
  });

  const unreadCountQuery = useQuery({
    queryKey: ['portal', 'notifications', 'unread-count', account?.id, linkedScopeKey],
    queryFn: () => portalService.listPortalNotifications({ unreadOnly: true, page: 0, size: 1 }),
    enabled: Boolean(account?.id),
  });

  const markReadMutation = useMutation({
    mutationFn: (notificationId: string) => portalService.markPortalNotificationRead(notificationId),
    onSuccess: () => {
      pushToast({ title: 'Notification marked as read', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['portal', 'notifications'] });
    },
    onError: (err) => {
      pushToast({
        title: 'Unable to update notification',
        message: normalizeApiError(err).message,
        tone: 'error',
      });
    },
  });

  const orders = ordersQuery.data?.items ?? [];
  const totalOrders = ordersQuery.data?.totalElements ?? 0;
  const activeOrdersCount = orders.filter((o) => ACTIVE_PORTAL_ORDER_STATUSES.has(o.status)).length;
  const inTransitCount = orders.filter((o) => IN_TRANSIT_PORTAL_ORDER_STATUSES.has(o.status)).length;
  const unreadNotificationsCount = unreadCountQuery.data?.totalElements ?? 0;
  const recentNotifications = notificationsQuery.data?.items ?? [];

  const companyNameById = new Map(linkedCompanies.map((c) => [c.companyId, c.companyName]));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Customer Portal"
        subtitle={
          account
            ? `Welcome back, ${account.fullName}. View your orders, delivery updates, and account details.`
            : 'View your orders, delivery updates, and account details.'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              leadingIcon={ClipboardList}
              onClick={() => navigate('/portal/orders')}
            >
              My Orders
            </Button>
            {linkedCompanies.length > 0 && (
              <Button leadingIcon={PlusCircle} onClick={() => navigate('/portal/orders/new')}>
                Place Order
              </Button>
            )}
          </div>
        }
      />

      {/* Spotlight Seller Context Card */}
      {linkedCompanies.length === 0 ? (
        <Card className="border-brand-tint-border bg-brand-tint/60">
          <EmptyState
            icon={Building2}
            title="No seller account linked yet"
            description="Your customer portal account is active, but no seller company has linked a customer profile to it yet. Contact your seller representative to link your account before placing orders."
            action={
              <Button variant="outline" onClick={() => navigate('/portal/profile')}>
                View Account Details
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          <Card className="border-brand-tint-border bg-brand-tint/70">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-brand">
                    Linked Seller Account
                  </span>
                  {activeCompany && (
                    <StatusBadge size="sm" label={activeCompany.linkStatus} tone="success" />
                  )}
                </div>
                {activeCompany && (
                  <>
                    <h2 className="text-lg font-semibold text-ink">
                      {activeCompany.companyName} ({activeCompany.companyCode})
                    </h2>
                    <p className="m-0 text-sm text-ink-secondary">
                      Customer Profile:{' '}
                      <strong className="text-ink">{activeCompany.customerName}</strong>
                    </p>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {linkedCompanies.length > 1 && (
                  <div className="min-w-[220px]">
                    <Select
                      aria-label="Active linked seller company"
                      value={activeCompany?.companyId ?? ''}
                      options={linkedCompanies.map((c) => ({
                        value: c.companyId,
                        label: `${c.companyName} — ${c.customerName}`,
                      }))}
                      onChange={(e) => selectLinkedCompany(e.target.value)}
                    />
                  </div>
                )}
                <Button leadingIcon={PlusCircle} onClick={() => navigate('/portal/orders/new')}>
                  Place Order
                </Button>
                <Button variant="outline" onClick={() => navigate('/portal/profile')}>
                  Profile &amp; Addresses
                </Button>
              </div>
            </div>
          </Card>

          {linkedCompanies.length > 1 && activeCompany && (
            <InlineNotice tone="info">
              Your account is linked to {linkedCompanies.length} seller companies. Orders and
              notifications shown below aggregate all active linked sellers, while{' '}
              <strong>{activeCompany.companyName}</strong> is selected as your default seller for
              new orders and saved addresses.
            </InlineNotice>
          )}
        </div>
      )}

      {/* Order & Notification Summary KPIs */}
      <SummaryStrip columns={3}>
        <KpiCard
          label="Active Orders"
          value={ordersQuery.isLoading ? '—' : activeOrdersCount}
          meta={`${totalOrders} total orders placed`}
          icon={ClipboardList}
          onClick={() => navigate('/portal/orders')}
        />
        <KpiCard
          label="In Fulfillment / Transit"
          value={ordersQuery.isLoading ? '—' : inTransitCount}
          meta="Confirmed, processing, or dispatched"
          icon={Truck}
          onClick={() => navigate('/portal/orders')}
        />
        <KpiCard
          label="Unread Notifications"
          value={unreadCountQuery.isLoading ? '—' : unreadNotificationsCount}
          meta="Order & delivery updates"
          icon={Bell}
          onClick={() => navigate('/portal/notifications')}
        />
      </SummaryStrip>

      {/* Recent Orders */}
      <section aria-label="Recent orders">
        <SectionHeader
          title="Recent Orders"
          subtitle="Your latest orders and shipment shortcuts"
          count={orders.length}
          actionLabel="View All Orders"
          actionTo="/portal/orders"
        />

        {ordersQuery.isError ? (
          <Alert
            tone="error"
            title="Could not load recent orders"
            description={normalizeApiError(ordersQuery.error).message}
            action={
              <Button size="sm" variant="outline" onClick={() => void ordersQuery.refetch()}>
                Retry
              </Button>
            }
          />
        ) : ordersQuery.isLoading ? (
          <ResponsiveGrid cols={3}>
            <Skeleton variant="card" rows={2} />
            <Skeleton variant="card" rows={2} />
            <Skeleton variant="card" rows={2} />
          </ResponsiveGrid>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={PackageCheck}
            title="No orders yet"
            description={
              linkedCompanies.length > 0
                ? 'Orders you place through the customer portal will appear here with live status and shipment tracking.'
                : 'Once your account is linked to a seller, your orders will appear here.'
            }
            action={
              linkedCompanies.length > 0 ? (
                <Button leadingIcon={PlusCircle} onClick={() => navigate('/portal/orders/new')}>
                  Place Your First Order
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ResponsiveGrid cols={3}>
            {orders.map((order) => {
              const badge = getStatusBadgeMeta(order.status);
              const reservationNotice = formatReservationNotice(
                order.status,
                order.reservationExpiresAt
              );
              return (
                <OrderStatusSummary
                  key={order.id}
                  variant="portal"
                  orderNumber={order.orderNumber}
                  statusLabel={badge.label}
                  statusTone={badge.tone}
                  companyName={
                    companyNameById.get(order.companyId) ?? order.customerNameSnapshot
                  }
                  totalPayable={order.totalPayableAmount}
                  paidAmount={order.paidAmount}
                  outstandingBalance={order.outstandingBalance}
                  currency={order.currency}
                  reservationNotice={reservationNotice}
                  actions={
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/portal/orders/${order.id}`)}
                      >
                        Details
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        leadingIcon={Truck}
                        onClick={() => navigate(`/portal/orders/${order.id}/tracking`)}
                      >
                        Track Delivery
                      </Button>
                    </>
                  }
                />
              );
            })}
          </ResponsiveGrid>
        )}
      </section>

      {/* Recent Notifications & Account Navigation */}
      <SplitLayout
        main={
          <Card className="flex flex-col gap-3">
            <SectionHeader
              title="Recent Notifications"
              subtitle="Order confirmations and delivery milestones"
              actionLabel="View All"
              actionTo="/portal/notifications"
              className="mb-0"
            />
            {notificationsQuery.isError ? (
              <InlineNotice tone="error">
                {normalizeApiError(notificationsQuery.error).message}
              </InlineNotice>
            ) : notificationsQuery.isLoading ? (
              <Skeleton variant="text" rows={3} />
            ) : recentNotifications.length === 0 ? (
              <p className="m-0 py-4 text-sm text-ink-muted">
                No notifications yet. Order and shipment updates will appear here.
              </p>
            ) : (
              <ul className="m-0 flex list-none flex-col divide-y divide-line-subtle p-0">
                {recentNotifications.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink">{item.subject}</span>
                        <StatusBadge
                          size="sm"
                          label={item.readAt ? 'Read' : 'Unread'}
                          tone={item.readAt ? 'neutral' : 'info'}
                        />
                      </div>
                      <p className="mt-0.5 mb-1 text-xs text-ink-secondary">{item.body}</p>
                      <span className="text-[11px] text-ink-muted">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </div>
                    {!item.readAt && (
                      <Button
                        size="sm"
                        variant="outline"
                        isLoading={markReadMutation.isPending}
                        onClick={() => markReadMutation.mutate(item.id)}
                      >
                        Mark Read
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        }
        aside={
          <Card className="flex flex-col gap-3">
            <h2 className="text-base font-semibold text-ink">Quick Links</h2>
            <nav aria-label="Portal quick links" className="flex flex-col gap-2 text-sm">
              <Link
                to="/portal/orders"
                className="flex items-center justify-between rounded-md border border-line-subtle px-3 py-2.5 font-medium text-ink hover:bg-surface-hover"
              >
                <span className="flex items-center gap-2">
                  <ClipboardList className="h-4 w-4 text-brand" aria-hidden="true" />
                  Order History
                </span>
                <span className="text-xs text-ink-muted">View all</span>
              </Link>
              <Link
                to="/portal/orders/new"
                className="flex items-center justify-between rounded-md border border-line-subtle px-3 py-2.5 font-medium text-ink hover:bg-surface-hover"
              >
                <span className="flex items-center gap-2">
                  <PlusCircle className="h-4 w-4 text-brand" aria-hidden="true" />
                  SKU / Variant Order Entry
                </span>
                <span className="text-xs text-ink-muted">New order</span>
              </Link>
              <Link
                to="/portal/profile"
                className="flex items-center justify-between rounded-md border border-line-subtle px-3 py-2.5 font-medium text-ink hover:bg-surface-hover"
              >
                <span className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-brand" aria-hidden="true" />
                  Profile &amp; Saved Addresses
                </span>
                <span className="text-xs text-ink-muted">View</span>
              </Link>
              <Link
                to="/portal/notifications/preferences"
                className="flex items-center justify-between rounded-md border border-line-subtle px-3 py-2.5 font-medium text-ink hover:bg-surface-hover"
              >
                <span className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-brand" aria-hidden="true" />
                  Notification Preferences
                </span>
                <span className="text-xs text-ink-muted">Manage</span>
              </Link>
            </nav>
          </Card>
        }
      />
    </div>
  );
}

