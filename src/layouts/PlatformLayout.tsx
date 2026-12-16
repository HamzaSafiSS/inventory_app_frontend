import { useState, type ReactNode } from 'react';
import {
  Activity,
  Building2,
  FileSearch,
  LayoutDashboard,
  ShieldCheck,
  Users,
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

const DEFAULT_PLATFORM_NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'platform-core',
    title: 'Platform Administration',
    items: [
      { id: 'platform-overview', label: 'Platform Overview', to: '/platform', icon: LayoutDashboard, end: true },
      { id: 'platform-companies', label: 'Tenant Companies', to: '/platform/companies', icon: Building2 },
      { id: 'platform-users', label: 'Platform Users', to: '/platform/users', icon: Users },
      { id: 'platform-monitoring', label: 'Jobs & Outbox', to: '/platform/monitoring', icon: Activity },
      { id: 'platform-audit', label: 'Platform Audit', to: '/platform/audit', icon: FileSearch },
      { id: 'platform-permissions', label: 'Permissions', to: '/platform/permissions', icon: ShieldCheck },
    ],
  },
];

export interface PlatformLayoutProps {
  navGroups?: NavGroupConfig[];
  children?: ReactNode;
}

export function PlatformLayout({
  navGroups = DEFAULT_PLATFORM_NAV_GROUPS,
  children,
}: PlatformLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const brandSlot = (
    <Link to="/platform" className="flex items-center gap-2.5 font-semibold text-ink">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface-dark text-xs font-bold text-ink-inverse">
        PA
      </span>
      {!sidebarCollapsed && <span className="truncate text-sm">{env.appName}</span>}
    </Link>
  );

  const platformModeBlock = (
    <div className="flex flex-col gap-1.5">
      <span className="inline-flex w-fit items-center gap-1.5 rounded-pill bg-surface-dark px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-inverse">
        <Icon icon={ShieldCheck} size="xs" />
        <span>Platform Admin Mode</span>
      </span>
      <span className="text-[11px] text-ink-muted">
        Isolated from company tenant operations
      </span>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <AppSidebar
        brandSlot={brandSlot}
        contextSlot={platformModeBlock}
        groups={navGroups}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        ariaLabel="Platform administration navigation"
      />

      <MobileNavDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Platform Administration"
        contextSlot={platformModeBlock}
        groups={navGroups}
        navAriaLabel="Platform administration mobile navigation"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          mobileMenuLabel="Open platform navigation"
          searchPlaceholder="Search platform (placeholder)"
          leftSlot={
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-dark px-3 py-1 text-xs font-semibold tracking-wide text-ink-inverse">
              <Icon icon={ShieldCheck} size="xs" />
              <span>PLATFORM ADMINISTRATION MODE</span>
            </span>
          }
          profileSlot={
            <DropdownMenu
              ariaLabel="Platform administrator menu"
              trigger={
                <button
                  type="button"
                  aria-label="Platform administrator menu"
                  className="inline-flex min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)] items-center gap-2 rounded-md border border-line-subtle bg-surface px-2.5 text-xs font-medium text-ink hover:bg-surface-hover"
                >
                  <Avatar name="Super Admin" size="sm" />
                  <span className="hidden sm:inline">Super Admin</span>
                </button>
              }
              items={[
                { id: 'platform-account-placeholder', label: 'Platform Profile (Phase 15.3)', icon: ShieldCheck, disabled: true },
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

