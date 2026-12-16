import { useState, type ReactNode } from 'react';
import { Building2, ClipboardList, Home, LogOut, PlusCircle, User } from 'lucide-react';
import { Outlet } from 'react-router';
import { Avatar } from '../components/data-display/KpiAndMeta';
import { ContentContainer } from '../components/layout/ContentContainer';
import { MobileNavDrawer } from '../components/navigation/MobileNavDrawer';
import type { NavGroupConfig } from '../components/navigation/NavItem';
import { PortalFooter, PortalHeader, type PortalNavItem } from '../components/navigation/PortalHeader';
import { DropdownMenu, type DropdownMenuItem } from '../components/overlay/DropdownMenu';
import { usePortalAuth } from '../features/authentication/PortalAuthContext';
import { env } from '../services/env';

const PORTAL_NAV_ITEMS: PortalNavItem[] = [
  { id: 'portal-overview', label: 'Overview', to: '/portal', end: true },
  { id: 'portal-orders', label: 'My Orders', to: '/portal/orders' },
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
    ],
  },
];

export interface PortalLayoutProps {
  children?: ReactNode;
}

export function PortalLayout({ children }: PortalLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { account, linkedCompanies, logout } = usePortalAuth();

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
                <span className="hidden sm:inline">{account?.fullName ?? 'Customer Account'}</span>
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
        groups={PORTAL_MOBILE_GROUPS}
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
        ]}
      />
    </div>
  );
}
