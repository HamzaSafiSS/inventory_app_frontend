import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../providers';
import { ErrorBoundary } from '../../components/common/ErrorBoundary';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PERMISSIONS } from '../../config/permissions';
import { appRoutes } from '../../routes/router';
import { authSessionStore } from '../../services/authSessionStore';
import * as healthService from '../../services/healthService';
import { portalService } from '../../services/portalService';
import { createTestQueryClient } from '../../test/test-utils';

const EMPLOYEE_AUTH_FIXTURE = {
  status: 'authenticated' as const,
  accessToken: 'test-employee-jwt',
  user: {
    id: 'user-1',
    fullName: 'Abebe Bikila',
    email: 'abebe@addistech.com',
    phoneNumber: null,
    actorType: 'INTERNAL_USER',
    accountStatus: 'ACTIVE',
    emailVerified: true,
  },
  activeCompany: {
    companyId: 'comp-1',
    companyCode: 'ATC',
    companyName: 'Addis Tech Ltd',
    membershipId: 'mem-1',
    roles: ['COMPANY_OWNER'],
    permissions: [PERMISSIONS.COMPANY_VIEW],
    companyWideLocationAccess: true,
    allowedBranchIds: [],
    allowedWarehouseIds: [],
  },
  memberships: [
    {
      membershipId: 'mem-1',
      companyId: 'comp-1',
      companyCode: 'ATC',
      companyName: 'Addis Tech Ltd',
      companyStatus: 'ACTIVE',
      membershipStatus: 'ACTIVE',
      joinedAt: '2026-01-01T00:00:00Z',
      roles: ['COMPANY_OWNER'],
    },
  ],
  permissions: [PERMISSIONS.COMPANY_VIEW],
  requiresCompanySelection: false,
};

const PORTAL_AUTH_FIXTURE = {
  status: 'authenticated' as const,
  accessToken: 'test-portal-jwt',
  account: {
    id: 'cust-acc-1',
    fullName: 'Selamawit Tadesse',
    email: 'selam@example.com',
    phoneNumber: null,
    accountStatus: 'ACTIVE',
    emailVerified: true,
  },
  linkedCompanies: [],
  selectedCompanyId: null,
};

function renderRoute(initialEntry: string) {
  const queryClient = createTestQueryClient();
  const memoryRouter = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });

  return render(
    <AppProviders
      queryClient={queryClient}
      employeeAuthInitialState={EMPLOYEE_AUTH_FIXTURE}
      portalAuthInitialState={PORTAL_AUTH_FIXTURE}
      disableAutoRestore
    >
      <RouterProvider router={memoryRouter} />
    </AppProviders>
  );
}

describe('Application foundation routing, layout isolation, and health status', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    authSessionStore.resetAllForTest();
  });

  it('renders backend UP status and ETB currency without linking to customer portal', async () => {
    vi.spyOn(healthService, 'fetchSystemHealth').mockResolvedValue({
      success: true,
      message: 'Health check completed',
      timestamp: '2026-12-06T09:00:00Z',
      errors: null,
      data: {
        application: 'Enterprise Inventory',
        status: 'UP',
        databaseStatus: 'UP',
        defaultCurrency: 'ETB',
        checkedAt: '2026-12-06T09:00:00Z',
      },
    });

    renderRoute('/');

    expect(screen.getByRole('heading', { name: /platform foundation/i })).toBeInTheDocument();
    expect(await screen.findByText('ETB')).toBeInTheDocument();
    expect(screen.getAllByText('UP')).toHaveLength(2);

    const links = screen.getAllByRole('link');
    expect(links.some((link) => link.getAttribute('href')?.startsWith('/portal'))).toBe(false);
  });

  it('renders offline alert when backend health check fails', async () => {
    vi.spyOn(healthService, 'fetchSystemHealth').mockRejectedValue(
      new Error('Unable to reach the backend server.')
    );

    renderRoute('/');

    expect(await screen.findByRole('alert')).toHaveTextContent(/backend unreachable/i);
  });

  it('renders the isolated customer portal route group without linking to employee workspace', async () => {
    vi.spyOn(portalService, 'listPortalOrders').mockResolvedValue({
      items: [],
      page: 0,
      size: 6,
      totalElements: 0,
      totalPages: 1,
    });
    vi.spyOn(portalService, 'listPortalNotifications').mockResolvedValue({
      items: [],
      page: 0,
      size: 5,
      totalElements: 0,
      totalPages: 1,
    });

    renderRoute('/portal');

    expect(screen.getByRole('heading', { name: /customer portal/i })).toBeInTheDocument();
    expect(await screen.findByText(/no seller account linked yet/i)).toBeInTheDocument();

    const links = screen.getAllByRole('link');
    expect(links.some((link) => link.getAttribute('href') === '/')).toBe(false);
  });

  it('maps StatusBadge tone="danger" to semantic --color-error-* design tokens', () => {
    render(<StatusBadge label="FAILED" tone="danger" />);
    const badge = screen.getByText('FAILED');
    expect(badge.className).toContain('--color-error-bg');
    expect(badge.className).toContain('--color-error-text');
    expect(badge.className).toContain('--color-error-border');
  });

  it('catches unexpected render errors in ErrorBoundary', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    function BrokenComponent(): never {
      throw new Error('Boom');
    }

    render(
      <ErrorBoundary>
        <BrokenComponent />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/something went wrong/i);
    consoleErrorSpy.mockRestore();
  });
});
