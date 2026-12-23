import { useMemo, useState, type ReactNode } from 'react';
import { ArrowLeftRight, Building2, LogOut, ShieldAlert, User } from 'lucide-react';
import { Link, Outlet, useNavigate } from 'react-router';
import { Icon } from '../components/common/Icon';
import { Avatar } from '../components/data-display/KpiAndMeta';
import { Alert } from '../components/feedback/Alert';
import { ContentContainer } from '../components/layout/ContentContainer';
import { AppSidebar } from '../components/navigation/AppSidebar';
import { MobileNavDrawer } from '../components/navigation/MobileNavDrawer';
import type { NavGroupConfig } from '../components/navigation/NavItem';
import { TopBar } from '../components/navigation/TopBar';
import { DropdownMenu, type DropdownMenuItem } from '../components/overlay/DropdownMenu';
import { buildEmployeeNavigation } from '../config/navigation';
import { SYSTEM_ROLES } from '../config/permissions';
import { useEmployeeAuth } from '../features/authentication/EmployeeAuthContext';
import { CompanySwitcher } from '../features/company/CompanySwitcher';
import { LocationSelector } from '../features/organization/LocationSelector';
import { useLocationScope } from '../features/organization/LocationContext';
import { NotificationBellMenu } from '../features/notifications/NotificationBellMenu';
import { env } from '../services/env';

export interface AppLayoutProps {
  navGroups?: NavGroupConfig[];
  children?: ReactNode;
}

export function AppLayout({ navGroups, children }: AppLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const {
    user,
    activeCompany,
    memberships,
    permissions,
    logout,
    logoutAll,
  } = useEmployeeAuth();
  const { hasZeroAssignedLocations } = useLocationScope();

  const resolvedNavGroups = useMemo(
    () => navGroups ?? buildEmployeeNavigation(permissions, user?.actorType),
    [navGroups, permissions, user?.actorType]
  );

  const activeRoles =
    activeCompany && activeCompany.roles.length > 0
      ? activeCompany.roles
      : user?.companyOwner
        ? [SYSTEM_ROLES.COMPANY_OWNER]
        : user?.actorType === 'SUPER_ADMIN'
          ? [SYSTEM_ROLES.SUPER_ADMINISTRATOR]
          : [];
  const roleLabel = activeRoles.length > 0 ? activeRoles.join(', ') : null;

  const brandSlot = (
    <Link
      to="/"
      title={roleLabel ? `${env.appName} — ${roleLabel}` : env.appName}
      className="flex min-w-0 items-center gap-2.5 font-semibold text-ink"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand text-xs font-bold text-ink-inverse">
        EI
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

  const sidebarContextSlot = activeCompany ? (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted">
        Active Company
      </span>
      <CompanySwitcher compact />
      <LocationSelector compact />
    </div>
  ) : (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted">
        Workspace Context
      </span>
      <span className="text-xs text-ink-secondary">No company selected</span>
    </div>
  );

  const profileMenuItems: DropdownMenuItem[] = [
    {
      id: 'identity-info',
      label: user ? `${user.fullName} (${activeCompany?.roles[0] ?? 'Member'})` : 'Workspace User',
      icon: User,
      disabled: true,
    },
    ...(memberships.length > 1
      ? [
          {
            id: 'switch-company',
            label: 'Switch Company',
            icon: ArrowLeftRight,
            onSelect: () => navigate('/select-company'),
            dividerAbove: true,
          },
        ]
      : []),
    ...(user?.companyOwner
      ? [
          {
            id: 'create-company',
            label: 'Create Company',
            icon: Building2,
            onSelect: () => navigate('/companies/new'),
            dividerAbove: memberships.length <= 1,
          },
        ]
      : []),
    {
      id: 'sign-out',
      label: 'Sign Out',
      icon: LogOut,
      tone: 'danger',
      dividerAbove: true,
      onSelect: () => {
        void logout();
      },
    },
    {
      id: 'sign-out-all',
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
        contextSlot={sidebarContextSlot}
        groups={resolvedNavGroups}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        ariaLabel="Employee workspace navigation"
      />

      <MobileNavDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title={env.appName}
        description={roleLabel ?? undefined}
        contextSlot={sidebarContextSlot}
        groups={resolvedNavGroups}
        navAriaLabel="Employee workspace mobile navigation"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          mobileMenuLabel="Open workspace navigation"
          searchPlaceholder="Search workspace..."
          notificationSlot={<NotificationBellMenu />}
          leftSlot={
            <div className="flex items-center gap-2 min-w-0">
              {activeCompany ? (
                <>
                  <div className="hidden sm:inline-flex">
                    <CompanySwitcher />
                  </div>
                  <div className="hidden md:inline-flex">
                    <LocationSelector />
                  </div>
                </>
              ) : (
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-line-subtle bg-subtle px-2.5 py-1 text-xs font-semibold text-ink">
                  <Icon icon={Building2} size="xs" className="text-brand" />
                  <span>Employee Workspace</span>
                </span>
              )}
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
                  <Avatar name={user?.fullName ?? 'Workspace User'} size="sm" />
                  <span className="hidden lg:inline max-w-[140px] truncate">{user?.fullName ?? 'Workspace User'}</span>
                </button>
              }
              items={profileMenuItems}
            />
          }
        />

        <main className="flex-1 min-w-0">
          <ContentContainer variant="workspace">
            {hasZeroAssignedLocations && (
              <Alert
                tone="warning"
                title="No assigned warehouse or branch scope"
                description="Your membership currently has zero branch or warehouse assignments. Operational actions remain restricted until a Company Administrator assigns locations."
                className="mb-5"
              />
            )}
            {children ?? <Outlet />}
          </ContentContainer>
        </main>
      </div>
    </div>
  );
}
