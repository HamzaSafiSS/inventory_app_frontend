import { useMemo, useState, type ReactNode } from 'react';
import { LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Link, Outlet } from 'react-router';
import { Icon } from '../components/common/Icon';
import { Avatar } from '../components/data-display/KpiAndMeta';
import { ContentContainer } from '../components/layout/ContentContainer';
import { AppSidebar } from '../components/navigation/AppSidebar';
import { MobileNavDrawer } from '../components/navigation/MobileNavDrawer';
import type { NavGroupConfig } from '../components/navigation/NavItem';
import { TopBar } from '../components/navigation/TopBar';
import { DropdownMenu, type DropdownMenuItem } from '../components/overlay/DropdownMenu';
import { buildPlatformNavigation } from '../config/navigation';
import { SYSTEM_ROLES } from '../config/permissions';
import { useEmployeeAuth } from '../features/authentication/EmployeeAuthContext';
import { env } from '../services/env';

export interface PlatformLayoutProps {
  navGroups?: NavGroupConfig[];
  children?: ReactNode;
}

export function PlatformLayout({
  navGroups,
  children,
}: PlatformLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, permissions, logout, logoutAll } = useEmployeeAuth();

  const resolvedNavGroups = useMemo(
    () => navGroups ?? buildPlatformNavigation(permissions, user?.actorType),
    [navGroups, permissions, user?.actorType]
  );

  const roleLabel =
    user?.actorType === 'SUPER_ADMIN' ? SYSTEM_ROLES.SUPER_ADMINISTRATOR : null;

  const brandSlot = (
    <Link
      to="/platform"
      title={roleLabel ? `${env.appName} — ${roleLabel}` : env.appName}
      className="flex min-w-0 items-center gap-2.5 font-semibold text-ink"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface-dark text-xs font-bold text-ink-inverse">
        PA
      </span>
      {!sidebarCollapsed && (
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm leading-tight">{env.appName}</span>
          {roleLabel && (
            <span className="mt-0.5 truncate text-[11px] font-medium leading-tight text-ink-muted">
              {roleLabel}
            </span>
          )}
        </div>
      )}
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

  const profileMenuItems: DropdownMenuItem[] = [
    {
      id: 'platform-identity',
      label: user ? `${user.fullName} (SUPER_ADMINISTRATOR)` : 'Super Administrator',
      icon: ShieldCheck,
      disabled: true,
    },
    {
      id: 'platform-sign-out',
      label: 'Sign Out',
      icon: LogOut,
      tone: 'danger',
      dividerAbove: true,
      onSelect: () => {
        void logout();
      },
    },
    {
      id: 'platform-sign-out-all',
      label: 'Sign Out All Devices',
      icon: ShieldAlert,
      tone: 'danger',
      onSelect: () => {
        void logoutAll();
      },
    },
  ];

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <AppSidebar
        brandSlot={brandSlot}
        contextSlot={platformModeBlock}
        groups={resolvedNavGroups}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        ariaLabel="Platform administration navigation"
      />

      <MobileNavDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Platform Administration"
        description={roleLabel ?? undefined}
        contextSlot={platformModeBlock}
        groups={resolvedNavGroups}
        navAriaLabel="Platform administration mobile navigation"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          mobileMenuLabel="Open platform navigation"
          searchPlaceholder="Search platform..."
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
                  <Avatar name={user?.fullName ?? 'Super Admin'} size="sm" />
                  <span className="hidden lg:inline max-w-[140px] truncate">{user?.fullName ?? 'Super Admin'}</span>
                </button>
              }
              items={profileMenuItems}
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
