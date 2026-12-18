import type { ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { hasAnyPlatformPermission } from '../config/permissions';
import { ErrorState } from '../components/feedback/ErrorState';
import { Spinner } from '../components/feedback/Spinner';
import {
  useEmployeeAuth,
  usePortalAuth,
} from '../features/authentication/index';
import { NoCompanyMembershipView } from '../features/authentication/pages/CompanySelectionPage';

function AuthLoadingGate({ label }: { label: string }) {
  return (
    <div
      aria-busy="true"
      className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas text-ink"
    >
      <Spinner size="lg" label={label} />
      <p className="text-sm font-medium text-ink-secondary">{label}</p>
    </div>
  );
}

export interface RequireEmployeeAuthProps {
  requiredAnyPermission?: readonly string[];
  requireActiveCompany?: boolean;
  children?: ReactNode;
}

export function RequireEmployeeAuth({
  requiredAnyPermission,
  requireActiveCompany = true,
  children,
}: RequireEmployeeAuthProps) {
  const {
    status,
    user,
    activeCompany,
    memberships,
    permissions,
    requiresCompanySelection,
    hasAnyPermission,
  } = useEmployeeAuth();
  const location = useLocation();

  if (status === 'initializing') {
    return <AuthLoadingGate label="Restoring workspace session..." />;
  }

  if (status === 'unauthenticated' || status === 'expired' || !user) {
    return (
      <Navigate
        to="/auth/login"
        replace
        state={{ from: location.pathname + location.search, expired: status === 'expired' }}
      />
    );
  }

  if (user.actorType === 'SUPER_ADMIN') {
    return <Navigate to="/platform" replace />;
  }

  if (user.actorType === 'CUSTOMER_PORTAL') {
    return (
      <ErrorState
        kind="forbidden"
        headingAs="h1"
        title="Workspace Access Restricted"
        description="Customer portal identities cannot access internal company operations."
      />
    );
  }

  if (requireActiveCompany && !activeCompany && memberships.length === 0) {
    if (user.companyOwner) {
      return <Navigate to="/companies/new" replace />;
    }
    return <NoCompanyMembershipView />;
  }

  if (requireActiveCompany && (requiresCompanySelection || !activeCompany)) {
    return <Navigate to="/select-company" replace state={{ from: location.pathname }} />;
  }

  if (requiredAnyPermission && requiredAnyPermission.length > 0) {
    if (permissions.length === 0 || !hasAnyPermission(requiredAnyPermission)) {
      return (
        <ErrorState
          kind="forbidden"
          headingAs="h1"
          title="Access Restricted"
          description="Your active company membership does not hold permission to access this module."
          action={
            <Link
              to="/"
              className="inline-flex min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)] items-center justify-center rounded-md border border-line-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-hover"
            >
              Return to Overview
            </Link>
          }
        />
      );
    }
  }

  return <>{children ?? <Outlet />}</>;
}

export interface RequirePlatformAuthProps {
  requiredPermission?: string;
  requiredAnyPermission?: readonly string[];
  children?: ReactNode;
}

export function RequirePlatformAuth({
  requiredPermission,
  requiredAnyPermission,
  children,
}: RequirePlatformAuthProps) {
  const { status, user, permissions, hasPermission, hasAnyPermission } = useEmployeeAuth();
  const location = useLocation();

  if (status === 'initializing') {
    return <AuthLoadingGate label="Verifying platform administration session..." />;
  }

  if (status === 'unauthenticated' || status === 'expired' || !user) {
    return (
      <Navigate
        to="/auth/login"
        replace
        state={{ from: location.pathname + location.search, expired: status === 'expired' }}
      />
    );
  }

  if (user.actorType !== 'SUPER_ADMIN') {
    return (
      <div className="mx-auto max-w-[680px] py-12 px-4">
        <ErrorState
          kind="forbidden"
          headingAs="h1"
          title="Platform Administration Restricted"
          description="Only authorized Super Administrators may access platform administration routes."
          action={
            <Link
              to="/"
              className="inline-flex min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)] items-center justify-center rounded-md border border-line-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-hover"
            >
              Return to Workspace
            </Link>
          }
        />
      </div>
    );
  }

  if (!hasAnyPlatformPermission(permissions)) {
    return (
      <div className="mx-auto max-w-[680px] py-12 px-4">
        <ErrorState
          kind="forbidden"
          headingAs="h1"
          title="Platform Permission Required"
          description="Your administrator identity does not hold any granted platform permissions."
        />
      </div>
    );
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <ErrorState
        kind="forbidden"
        headingAs="h1"
        title="Platform Permission Required"
        description="Your platform role assignment does not grant access to this section."
      />
    );
  }

  if (requiredAnyPermission && requiredAnyPermission.length > 0 && !hasAnyPermission(requiredAnyPermission)) {
    return (
      <ErrorState
        kind="forbidden"
        headingAs="h1"
        title="Platform Permission Required"
        description="Your platform role assignment does not grant access to this section."
      />
    );
  }

  return <>{children ?? <Outlet />}</>;
}

export function RequirePortalAuth({ children }: { children?: ReactNode }) {
  const { status, account } = usePortalAuth();
  const location = useLocation();

  if (status === 'initializing') {
    return <AuthLoadingGate label="Restoring customer portal session..." />;
  }

  if (status === 'unauthenticated' || status === 'expired' || !account) {
    return (
      <Navigate
        to="/portal/auth/login"
        replace
        state={{ from: location.pathname + location.search, expired: status === 'expired' }}
      />
    );
  }

  return <>{children ?? <Outlet />}</>;
}

export function RedirectIfEmployeeAuthenticated({ children }: { children: ReactNode }) {
  const { status, user, requiresCompanySelection } = useEmployeeAuth();

  if (status === 'initializing') {
    return <AuthLoadingGate label="Checking session..." />;
  }

  if (status === 'authenticated' && user) {
    if (user.actorType === 'SUPER_ADMIN') {
      return <Navigate to="/platform" replace />;
    }
    if (requiresCompanySelection) {
      return <Navigate to="/select-company" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

export function RedirectIfPortalAuthenticated({ children }: { children: ReactNode }) {
  const { status, account } = usePortalAuth();

  if (status === 'initializing') {
    return <AuthLoadingGate label="Checking portal session..." />;
  }

  if (status === 'authenticated' && account) {
    return <Navigate to="/portal" replace />;
  }

  return <>{children}</>;
}

