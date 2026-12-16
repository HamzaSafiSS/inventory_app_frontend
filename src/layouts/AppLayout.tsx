import { useState, type ReactNode } from 'react';
import {
  Activity,
  Boxes,
  Building2,
  ClipboardList,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  User,
} from 'lucide-react';
import { Link, Outlet } from 'react-router';
import { Icon } from '../components/common/Icon';
import { Avatar } from '../components/data-display/KpiAndMeta';
import { ContentContainer } from '../components/layout/ContentContainer';
import { AppSidebar } from '../components/navigation/AppSidebar';
import { MobileNavDrawer } from '../components/navigation/MobileNavDrawer';
import type { NavGroupConfig } from '../components/navigation/NavItem';
import { TopBar } from '../components/navigation/TopBar';
import { DropdownMenu } from '../components/overlay/DropdownMenu';
import { env } from '../services/env';

const DEFAULT_WORKSPACE_NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'home',
    title: 'Home',
    items: [
      { id: 'overview', label: 'Workspace Status', to: '/', icon: LayoutDashboard, end: true },
    ],
  },
  {
    id: 'catalog-inventory',
    title: 'Catalog & Inventory',
    items: [
      { id: 'products', label: 'Products & Variants', to: '/products', icon: Package },
      { id: 'inventory', label: 'Stock Balances', to: '/inventory/balances', icon: Boxes },
    ],
  },
  {
    id: 'procurement',
    title: 'Procurement & Suppliers',
    items: [
      { id: 'purchase-orders', label: 'Purchase Orders', to: '/procurement/orders', icon: ClipboardList },
    ],
  },
  {
    id: 'sales-finance',
    title: 'Sales & Finance',
    items: [
      { id: 'sales-orders', label: 'Sales Orders', to: '/orders', icon: ShoppingCart },
    ],
  },
  {
    id: 'fulfillment-delivery',
    title: 'Fulfillment & Delivery',
    items: [
      { id: 'deliveries', label: 'Deliveries', to: '/deliveries', icon: Truck },
    ],
  },
  {
    id: 'administration',
    title: 'Administration',
    items: [
      { id: 'organization', label: 'Organization', to: '/admin/organization', icon: Building2 },
    ],
  },
];

export interface AppLayoutProps {
  navGroups?: NavGroupConfig[];
  children?: ReactNode;
}

export function AppLayout({ navGroups = DEFAULT_WORKSPACE_NAV_GROUPS, children }: AppLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const brandSlot = (
    <Link to="/" className="flex items-center gap-2.5 font-semibold text-ink">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand text-xs font-bold text-ink-inverse">
        EI
      </span>
      {!sidebarCollapsed && <span className="truncate text-sm">{env.appName}</span>}
    </Link>
  );

  const contextPlaceholder = (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted">
        Workspace Context
      </span>
      <span className="truncate text-xs font-semibold text-ink">Company Workspace</span>
      <span className="inline-flex w-fit items-center rounded-pill bg-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
        Scope placeholder
      </span>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <AppSidebar
        brandSlot={brandSlot}
        contextSlot={contextPlaceholder}
        groups={navGroups}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        ariaLabel="Employee workspace navigation"
      />

      <MobileNavDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title={env.appName}
        contextSlot={contextPlaceholder}
        groups={navGroups}
        navAriaLabel="Employee workspace mobile navigation"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          mobileMenuLabel="Open workspace navigation"
          searchPlaceholder="Search workspace (placeholder)"
          leftSlot={
            <div className="flex items-center gap-2 min-w-0">
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-line-subtle bg-subtle px-2.5 py-1 text-xs font-semibold text-ink">
                <Icon icon={Building2} size="xs" className="text-brand" />
                <span>Employee Workspace</span>
              </span>
              <span className="hidden md:inline-flex items-center gap-1 rounded-pill bg-brand-tint px-2.5 py-0.5 text-[11px] font-medium text-brand">
                <Icon icon={Activity} size="xs" />
                <span>Foundation Shell</span>
              </span>
            </div>
          }
          profileSlot={
            <DropdownMenu
              ariaLabel="User profile menu"
              trigger={
                <button
                  type="button"
                  aria-label="User profile menu"
                  className="inline-flex min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)] items-center gap-2 rounded-md border border-line-subtle bg-surface px-2.5 text-xs font-medium text-ink hover:bg-surface-hover"
                >
                  <Avatar name="Workspace User" size="sm" />
                  <span className="hidden sm:inline">Workspace User</span>
                </button>
              }
              items={[
                { id: 'account-placeholder', label: 'Account (Phase 15.3)', icon: User, disabled: true },
              ]}
            />
          }
        />

        <main className="flex-1 min-w-0">
          <ContentContainer variant="workspace">
            {children ?? <Outlet />}
          </ContentContainer>
        </main>
      </div>
    </div>
  );
}
