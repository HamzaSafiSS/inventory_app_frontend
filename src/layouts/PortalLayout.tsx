import { useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Building2,
  CheckCheck,
  ClipboardList,
  Home,
  LogOut,
  PlusCircle,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { Link, Outlet, useNavigate } from 'react-router';
import { StatusBadge } from '../components/common/StatusBadge';
import { Avatar } from '../components/data-display/KpiAndMeta';
import { ContentContainer } from '../components/layout/ContentContainer';
import { MobileNavDrawer } from '../components/navigation/MobileNavDrawer';
import type { NavGroupConfig } from '../components/navigation/NavItem';
import { PortalFooter, PortalHeader, type PortalNavItem } from '../components/navigation/PortalHeader';
import { DropdownMenu, type DropdownMenuItem } from '../components/overlay/DropdownMenu';
import { Popover } from '../components/overlay/Popover';
import { Button } from '../components/ui/Button';
import { IconButton } from '../components/ui/IconButton';
import { usePortalAuth } from '../features/authentication/PortalAuthContext';
import { buildLinkedScopeKey } from '../features/portal/portalUtils';
import { env } from '../services/env';
import { portalService } from '../services/portalService';
import { formatDateTime } from '../utils/formatters';

const PORTAL_NAV_ITEMS: PortalNavItem[] = [
  { id: 'portal-overview', label: 'Overview', to: '/portal', end: true },
  { id: 'portal-orders', label: 'My Orders', to: '/portal/orders', excludePrefix: '/portal/orders/new' },
  { id: 'portal-new-order', label: 'Place Order', to: '/portal/orders/new' },
  { id: 'portal-profile', label: 'Profile & Addresses', to: '/portal/profile' },
];

const PORTAL_MOBILE_GROUPS: NavGroupConfig[] = [
  {
    id: 'portal-nav',
    title: 'Customer Portal',
    items: [
      { id: 'portal-overview', label: 'Overview', to: '/portal', icon: Home, end: true },
      { id: 'portal-orders', label: 'My Orders', to: '/portal/orders', icon: ClipboardList },
      { id: 'portal-new-order', label: 'Place Order', to: '/portal/orders/new', icon: PlusCircle },
      { id: 'portal-profile', label: 'Profile & Addresses', to: '/portal/profile', icon: User },
      { id: 'portal-notifications', label: 'Notifications', to: '/portal/notifications', icon: Bell },
      {
        id: 'portal-notification-prefs',
        label: 'Notification Preferences',
        to: '/portal/notifications/preferences',
        icon: SlidersHorizontal,
      },
    ],
  },
];

export interface PortalLayoutProps {
  children?: ReactNode;
}

export function PortalLayout({ children }: PortalLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { account, linkedCompanies, selectedCompanyId, logout } = usePortalAuth();

  const activeLinkedCompany =
    linkedCompanies.find((c) => c.companyId === selectedCompanyId) ?? linkedCompanies[0] ?? null;
  const linkedScopeKey = buildLinkedScopeKey(linkedCompanies);

  const unreadQuery = useQuery({
    queryKey: ['portal', 'notifications', 'unread-header', account?.id, linkedScopeKey],
    queryFn: () => portalService.listPortalNotifications({ unreadOnly: true, page: 0, size: 5 }),
    enabled: Boolean(account?.id),
    staleTime: 30_000,
  });

  const markReadMutation = useMutation({
    mutationFn: (notificationId: string) => portalService.markPortalNotificationRead(notificationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['portal', 'notifications'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => portalService.markAllPortalNotificationsRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['portal', 'notifications'] });
    },
  });

  const unreadItems = unreadQuery.data?.items ?? [];
  const unreadCount = unreadQuery.data?.totalElements ?? 0;

  const profileMenuItems: DropdownMenuItem[] = [
    {
      id: 'portal-account-info',
      label: account ? `${account.fullName} (${account.email})` : 'Customer Account',
      icon: User,
      disabled: true,
    },
    {
      id: 'portal-linked-companies',
      label: `Linked Companies: ${linkedCompanies.length}`,
      icon: Building2,
      disabled: true,
    },
    {
      id: 'portal-menu-profile',
      label: 'Profile & Addresses',
      icon: User,
      dividerAbove: true,
      onSelect: () => navigate('/portal/profile'),
    },
    {
      id: 'portal-menu-notifications',
      label: unreadCount > 0 ? `Notifications (${unreadCount})` : 'Notifications',
      icon: Bell,
      onSelect: () => navigate('/portal/notifications'),
    },
    {
      id: 'portal-menu-preferences',
      label: 'Notification Preferences',
      icon: SlidersHorizontal,
      onSelect: () => navigate('/portal/notifications/preferences'),
    },
    {
      id: 'portal-sign-out',
      label: 'Sign Out',
      icon: LogOut,
      tone: 'danger',
      dividerAbove: true,
      onSelect: () => {
        void logout();
      },
    },
  ];

  const notificationSlot = (
    <Popover
      align="end"
      ariaLabel="Portal notifications"
      widthClassName="w-[360px] max-w-[calc(100vw-2rem)]"
      trigger={
        <div className="relative inline-flex">
          <IconButton
            icon={Bell}
            variant="outline"
            aria-label={
              unreadCount > 0
                ? `Portal notifications (${unreadCount} unread)`
                : 'Portal notifications'
            }
            tooltip="Notifications"
          />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-pill bg-brand px-1 text-[10px] font-bold text-ink-inverse tabular-nums"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </div>
      }
    >
      {({ close }) => (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-line-subtle pb-2">
            <span className="text-sm font-semibold text-ink">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markAllReadMutation.isPending}
                onClick={() => markAllReadMutation.mutate()}
                className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>

          {unreadItems.length === 0 ? (
            <p className="m-0 py-3 text-center text-xs text-ink-muted">
              No unread notifications.
            </p>
          ) : (
            <ul className="m-0 flex max-h-72 list-none flex-col gap-2 overflow-y-auto p-0">
              {unreadItems.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-1 rounded-md border border-line-subtle bg-subtle/40 p-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-ink">{item.subject}</span>
                    <StatusBadge size="sm" label="Unread" tone="info" />
                  </div>
                  <p className="m-0 line-clamp-2 text-ink-secondary">{item.body}</p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-ink-muted">
                      {formatDateTime(item.createdAt)}
                    </span>
                    <button
                      type="button"
                      onClick={() => markReadMutation.mutate(item.id)}
                      className="text-[11px] font-medium text-brand hover:underline"
                    >
                      Mark read
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between border-t border-line-subtle pt-2 text-xs">
            <Link
              to="/portal/notifications"
              onClick={close}
              className="font-semibold text-brand hover:underline"
            >
              View all notifications
            </Link>
            <Link
              to="/portal/notifications/preferences"
              onClick={close}
              className="font-medium text-ink-secondary hover:text-ink hover:underline"
            >
              Preferences
            </Link>
          </div>
        </div>
      )}
    </Popover>
  );

  return (
    <div className="flex min-h-screen flex-col bg-portal text-ink">
      <PortalHeader
        brandName={`${env.appName} — Customer Portal`}
        brandEmblem={
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand text-xs font-bold text-ink-inverse">
            CP
          </span>
        }
        navItems={PORTAL_NAV_ITEMS}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        unreadNotificationsCount={unreadCount}
        notificationSlot={notificationSlot}
        profileSlot={
          <DropdownMenu
            ariaLabel="Customer account menu"
            trigger={
              <button
                type="button"
                aria-label="Customer account menu"
                className="inline-flex min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)] items-center gap-2 rounded-md border border-line-subtle bg-surface px-2.5 text-xs font-medium text-ink hover:bg-surface-hover"
              >
                <Avatar name={account?.fullName ?? 'Customer Account'} size="sm" />
                <span className="hidden lg:inline max-w-[140px] truncate">{account?.fullName ?? 'Customer Account'}</span>
              </button>
            }
            items={profileMenuItems}
          />
        }
      />

      <MobileNavDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Customer Portal"
        contextSlot={
          account ? (
            <div className="flex flex-col gap-1 text-xs">
              <span className="font-semibold text-ink">{account.fullName}</span>
              <span className="text-ink-muted">{account.email}</span>
              {activeLinkedCompany && (
                <span className="mt-1 text-ink-secondary">
                  Seller: <strong>{activeLinkedCompany.companyName}</strong>
                </span>
              )}
            </div>
          ) : undefined
        }
        groups={PORTAL_MOBILE_GROUPS}
        footerSlot={
          <Button
            variant="destructive-outline"
            leadingIcon={LogOut}
            className="w-full"
            onClick={() => {
              setMobileMenuOpen(false);
              void logout();
            }}
          >
            Sign Out
          </Button>
        }
        navAriaLabel="Customer portal mobile navigation"
      />

      <main className="flex-1 min-w-0">
        <ContentContainer variant="portal">
          {children ?? <Outlet />}
        </ContentContainer>
      </main>

      <PortalFooter
        brandName={`${env.appName} — Customer Portal`}
        links={[
          { label: 'Overview', to: '/portal' },
          { label: 'My Orders', to: '/portal/orders' },
          { label: 'Place Order', to: '/portal/orders/new' },
          { label: 'Profile & Addresses', to: '/portal/profile' },
          { label: 'Notifications', to: '/portal/notifications' },
        ]}
      />
    </div>
  );
}
