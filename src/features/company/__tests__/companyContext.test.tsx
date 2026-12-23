import { useQuery } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { PERMISSIONS } from '../../../config/permissions';
import { appRoutes } from '../../../routes/router';
import { NormalizedApiError } from '../../../services/apiClient';
import { authService } from '../../../services/authService';
import { authSessionStore } from '../../../services/authSessionStore';
import * as healthService from '../../../services/healthService';
import { organizationService } from '../../../services/organizationService';
import { createTestQueryClient } from '../../../test/test-utils';
import { useEmployeeAuth } from '../../authentication/EmployeeAuthContext';

const TWO_MEMBERSHIPS = [
  {
    membershipId: 'mem-atc',
    companyId: 'comp-atc',
    companyCode: 'ATC',
    companyName: 'Addis Tech Ltd',
    companyStatus: 'ACTIVE',
    membershipStatus: 'ACTIVE',
    joinedAt: '2026-01-01T00:00:00Z',
    roles: ['COMPANY_OWNER'],
  },
  {
    membershipId: 'mem-rvd',
    companyId: 'comp-rvd',
    companyCode: 'RVD',
    companyName: 'Rift Valley Dist',
    companyStatus: 'ACTIVE',
    membershipStatus: 'ACTIVE',
    joinedAt: '2026-02-01T00:00:00Z',
    roles: ['SALES_STAFF_CASHIER'],
  },
];

describe('Phase 15.3 Multi-Company Context & Switching', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    authSessionStore.resetAllForTest();
    vi.spyOn(organizationService, 'getHierarchy').mockResolvedValue([]);
    vi.spyOn(healthService, 'fetchSystemHealth').mockResolvedValue({
      success: true,
      message: 'OK',
      timestamp: '2026-12-16T06:00:00Z',
      errors: null,
      data: {
        application: 'Enterprise Inventory',
        status: 'UP',
        databaseStatus: 'UP',
        defaultCurrency: 'ETB',
        checkedAt: '2026-12-16T06:00:00Z',
      },
    });
  });

  it('routes multi-company user requiring selection to /select-company and switches into chosen company', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'switchActiveCompany').mockResolvedValue({
      tokenType: 'Bearer',
      accessToken: 'jwt-atc',
      expiresInSeconds: 900,
      user: {
        id: 'u-1',
        fullName: 'Multi User',
        email: 'multi@example.com',
        phoneNumber: null,
        actorType: 'INTERNAL_USER',
        accountStatus: 'ACTIVE',
        emailVerified: true,
      },
      activeCompany: {
        companyId: 'comp-atc',
        companyCode: 'ATC',
        companyName: 'Addis Tech Ltd',
        membershipId: 'mem-atc',
        roles: ['COMPANY_OWNER'],
        permissions: [PERMISSIONS.COMPANY_VIEW, PERMISSIONS.PURCHASE_ORDER_VIEW],
        companyWideLocationAccess: true,
        allowedBranchIds: [],
        allowedWarehouseIds: [],
      },
      memberships: TWO_MEMBERSHIPS,
      requiresCompanySelection: false,
    });

    const router = createMemoryRouter(appRoutes, { initialEntries: ['/'] });
    render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'jwt-unscoped',
          user: {
            id: 'u-1',
            fullName: 'Multi User',
            email: 'multi@example.com',
            phoneNumber: null,
            actorType: 'INTERNAL_USER',
            accountStatus: 'ACTIVE',
            emailVerified: true,
          },
          activeCompany: null,
          memberships: TWO_MEMBERSHIPS,
          permissions: [],
          requiresCompanySelection: true,
        }}
      >
        <RouterProvider router={router} />
      </AppProviders>
    );

    expect(await screen.findByRole('heading', { name: /select active company/i })).toBeInTheDocument();
    const enterButtons = screen.getAllByRole('button', { name: /enter/i });
    await user.click(enterButtons[0]);

    expect(await screen.findByRole('heading', { name: /platform foundation/i })).toBeInTheDocument();
    expect(authSessionStore.getEmployeeActiveCompanyId()).toBe('comp-atc');
  });

  it('clears stale query cache and updates permissions when switching between companies', async () => {
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(['orders', 'comp-atc'], [{ id: 'stale-order-from-atc' }]);

    vi.spyOn(authService, 'switchActiveCompany').mockResolvedValue({
      tokenType: 'Bearer',
      accessToken: 'jwt-rvd',
      expiresInSeconds: 900,
      user: {
        id: 'u-1',
        fullName: 'Multi User',
        email: 'multi@example.com',
        phoneNumber: null,
        actorType: 'INTERNAL_USER',
        accountStatus: 'ACTIVE',
        emailVerified: true,
      },
      activeCompany: {
        companyId: 'comp-rvd',
        companyCode: 'RVD',
        companyName: 'Rift Valley Dist',
        membershipId: 'mem-rvd',
        roles: ['SALES_STAFF_CASHIER'],
        permissions: [PERMISSIONS.ORDER_VIEW, PERMISSIONS.PAYMENT_VIEW],
        companyWideLocationAccess: false,
        allowedBranchIds: [],
        allowedWarehouseIds: [],
      },
      memberships: TWO_MEMBERSHIPS,
      requiresCompanySelection: false,
    });

    function CachedConsumerProbe() {
      const { activeCompany } = useEmployeeAuth();
      const { data } = useQuery({
        queryKey: ['orders', 'comp-atc'],
        queryFn: async () => [{ id: 'refetched-empty' }],
        enabled: false,
      });
      return (
        <div>
          <span data-testid="active-co">{activeCompany?.companyCode}</span>
          <span data-testid="stale-len">{data ? data.length : 0}</span>
        </div>
      );
    }

    const router = createMemoryRouter(appRoutes, { initialEntries: ['/'] });

    render(
      <AppProviders
        queryClient={queryClient}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'jwt-atc',
          user: {
            id: 'u-1',
            fullName: 'Multi User',
            email: 'multi@example.com',
            phoneNumber: null,
            actorType: 'INTERNAL_USER',
            accountStatus: 'ACTIVE',
            emailVerified: true,
          },
          activeCompany: {
            companyId: 'comp-atc',
            companyCode: 'ATC',
            companyName: 'Addis Tech Ltd',
            membershipId: 'mem-atc',
            roles: ['COMPANY_OWNER'],
            permissions: [PERMISSIONS.COMPANY_VIEW, PERMISSIONS.PURCHASE_ORDER_VIEW],
            companyWideLocationAccess: true,
            allowedBranchIds: [],
            allowedWarehouseIds: [],
          },
          memberships: TWO_MEMBERSHIPS,
          permissions: [PERMISSIONS.COMPANY_VIEW, PERMISSIONS.PURCHASE_ORDER_VIEW],
          requiresCompanySelection: false,
        }}
      >
        <RouterProvider router={router} />
        <CachedConsumerProbe />
      </AppProviders>
    );

    // Initially ATC shows Purchase Orders in sidebar and stale cache exists
    expect(screen.getAllByText('Purchase Orders').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTestId('stale-len')).toHaveTextContent('1');

    await user.click(screen.getAllByRole('button', { name: /switch active company/i })[0]);
    await user.click(screen.getByRole('button', { name: /rift valley dist/i }));

    await waitFor(() => {
      expect(screen.getByTestId('active-co')).toHaveTextContent('RVD');
    });

    // Stale ATC cache cleared and Purchase Orders removed from sidebar for Cashier membership
    expect(screen.getByTestId('stale-len')).toHaveTextContent('0');
    expect(screen.queryByText('Purchase Orders')).not.toBeInTheDocument();
    expect(screen.getAllByText('Sales Orders').length).toBeGreaterThanOrEqual(1);
    expect(authSessionStore.getEmployeeActiveCompanyId()).toBe('comp-rvd');
  });

  it('handles revoked/denied membership on company switch and zero-membership state cleanly', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'switchActiveCompany').mockRejectedValue(
      new NormalizedApiError({
        code: 'COMPANY_ACCESS_DENIED',
        message: 'You do not have an active membership in the requested company',
        status: 403,
      })
    );

    const router = createMemoryRouter(appRoutes, { initialEntries: ['/'] });
    render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'jwt-atc',
          user: {
            id: 'u-1',
            fullName: 'User',
            email: 'user@example.com',
            phoneNumber: null,
            actorType: 'INTERNAL_USER',
            accountStatus: 'ACTIVE',
            emailVerified: true,
          },
          activeCompany: {
            companyId: 'comp-atc',
            companyCode: 'ATC',
            companyName: 'Addis Tech Ltd',
            membershipId: 'mem-atc',
            roles: ['COMPANY_OWNER'],
            permissions: [PERMISSIONS.COMPANY_VIEW],
            companyWideLocationAccess: true,
            allowedBranchIds: [],
            allowedWarehouseIds: [],
          },
          memberships: TWO_MEMBERSHIPS,
          permissions: [PERMISSIONS.COMPANY_VIEW],
          requiresCompanySelection: false,
        }}
      >
        <RouterProvider router={router} />
      </AppProviders>
    );

    await user.click(screen.getAllByRole('button', { name: /switch active company/i })[0]);
    await user.click(screen.getByRole('button', { name: /rift valley dist/i }));

    expect(await screen.findByText(/you do not have an active membership/i)).toBeInTheDocument();
    expect(authSessionStore.getEmployeeActiveCompanyId()).toBe('comp-atc');
  });

  it('shows No Active Company Membership view when an internal user has zero active memberships', () => {
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/'] });
    render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'jwt-no-mem',
          user: {
            id: 'u-2',
            fullName: 'Unassigned User',
            email: 'unassigned@example.com',
            phoneNumber: null,
            actorType: 'INTERNAL_USER',
            accountStatus: 'ACTIVE',
            emailVerified: true,
          },
          activeCompany: null,
          memberships: [],
          permissions: [],
          requiresCompanySelection: false,
        }}
      >
        <RouterProvider router={router} />
      </AppProviders>
    );

    expect(screen.getByRole('heading', { name: /no active company membership/i })).toBeInTheDocument();
  });

  it('displays Active Company, company name, Create Company Administrator, and Create New Company in order for Company Owner', async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/'] });
    render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'jwt-owner',
          user: {
            id: 'u-owner',
            fullName: 'Owner User',
            email: 'owner@example.com',
            phoneNumber: null,
            actorType: 'INTERNAL_USER',
            accountStatus: 'ACTIVE',
            emailVerified: true,
            companyOwner: true,
          },
          activeCompany: {
            companyId: 'comp-atc',
            companyCode: 'ATC',
            companyName: 'Addis Tech Ltd',
            membershipId: 'mem-atc',
            roles: ['COMPANY_OWNER'],
            permissions: [PERMISSIONS.COMPANY_VIEW],
            companyWideLocationAccess: true,
            allowedBranchIds: [],
            allowedWarehouseIds: [],
          },
          memberships: TWO_MEMBERSHIPS,
          permissions: [PERMISSIONS.COMPANY_VIEW],
          requiresCompanySelection: false,
        }}
      >
        <RouterProvider router={router} />
      </AppProviders>
    );

    await user.click(screen.getAllByRole('button', { name: /switch active company/i })[0]);

    const popover = screen.getByRole('dialog');
    const scoped = within(popover);
    const activeLabel = scoped.getByText('Active Company');
    const companyName = scoped.getByText('Addis Tech Ltd');
    const createAdminBtn = scoped.getByRole('button', { name: /create company administrator/i });
    const createCompanyBtn = scoped.getByRole('button', { name: /create new company/i });

    expect(scoped.queryByText(/authorized memberships/i)).not.toBeInTheDocument();
    expect(scoped.queryByText('COMPANY_OWNER')).not.toBeInTheDocument();
    expect(activeLabel.compareDocumentPosition(companyName) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(companyName.compareDocumentPosition(createAdminBtn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(createAdminBtn.compareDocumentPosition(createCompanyBtn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await user.click(createAdminBtn);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('displays only Active Company and company name for Company Administrator without role badges, memberships, or owner creation actions', async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/'] });
    render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'jwt-admin',
          user: {
            id: 'u-admin',
            fullName: 'Admin User',
            email: 'admin@example.com',
            phoneNumber: null,
            actorType: 'INTERNAL_USER',
            accountStatus: 'ACTIVE',
            emailVerified: true,
            companyOwner: false,
          },
          activeCompany: {
            companyId: 'comp-atc',
            companyCode: 'ATC',
            companyName: 'Addis Tech Ltd',
            membershipId: 'mem-admin',
            roles: ['COMPANY_ADMINISTRATOR'],
            permissions: [PERMISSIONS.COMPANY_VIEW],
            companyWideLocationAccess: true,
            allowedBranchIds: [],
            allowedWarehouseIds: [],
          },
          memberships: [
            {
              membershipId: 'mem-admin',
              companyId: 'comp-atc',
              companyCode: 'ATC',
              companyName: 'Addis Tech Ltd',
              companyStatus: 'ACTIVE',
              membershipStatus: 'ACTIVE',
              joinedAt: '2026-01-01T00:00:00Z',
              roles: ['COMPANY_ADMINISTRATOR'],
            },
          ],
          permissions: [PERMISSIONS.COMPANY_VIEW],
          requiresCompanySelection: false,
        }}
      >
        <RouterProvider router={router} />
      </AppProviders>
    );

    await user.click(screen.getAllByRole('button', { name: /switch active company/i })[0]);

    const popover = screen.getByRole('dialog');
    const scoped = within(popover);
    const activeLabel = scoped.getByText('Active Company');
    const companyName = scoped.getByText('Addis Tech Ltd');

    expect(activeLabel.compareDocumentPosition(companyName) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(scoped.queryByText('COMPANY_ADMINISTRATOR')).not.toBeInTheDocument();
    expect(scoped.queryByText(/authorized memberships/i)).not.toBeInTheDocument();
    expect(scoped.queryByRole('button', { name: /create company administrator/i })).not.toBeInTheDocument();
    expect(scoped.queryByRole('button', { name: /create new company/i })).not.toBeInTheDocument();
  });
});

