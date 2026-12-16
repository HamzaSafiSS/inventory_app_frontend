import { act, render, screen, waitFor } from '@testing-library/react';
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
import { portalAuthService } from '../../../services/portalAuthService';
import { createTestQueryClient } from '../../../test/test-utils';
import { useEmployeeAuth } from '../EmployeeAuthContext';
import { usePortalAuth } from '../PortalAuthContext';

function renderAuthRouter(
  initialEntry: string,
  options: {
    disableAutoRestore?: boolean;
    employeeInitial?: Parameters<typeof AppProviders>[0]['employeeAuthInitialState'];
    portalInitial?: Parameters<typeof AppProviders>[0]['portalAuthInitialState'];
  } = {}
) {
  const queryClient = createTestQueryClient();
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });

  return render(
    <AppProviders
      queryClient={queryClient}
      disableAutoRestore={options.disableAutoRestore ?? true}
      employeeAuthInitialState={options.employeeInitial}
      portalAuthInitialState={options.portalInitial}
    >
      <RouterProvider router={router} />
    </AppProviders>
  );
}

describe('Phase 15.3 Authentication Flows & Session Isolation', () => {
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

  it('logs in an internal employee, stores access token in memory only, and navigates to workspace', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'login').mockResolvedValue({
      tokenType: 'Bearer',
      accessToken: 'jwt-emp-123',
      expiresInSeconds: 900,
      user: {
        id: 'u-1',
        fullName: 'Abebe Manager',
        email: 'abebe@addis.com',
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
      requiresCompanySelection: false,
    });

    renderAuthRouter('/auth/login');

    await user.type(screen.getByLabelText(/work email/i), 'abebe@addis.com');
    await user.type(screen.getByLabelText(/^password/i), 'StrongPass!123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: /platform foundation/i })).toBeInTheDocument();
    expect(authSessionStore.getEmployeeAccessToken()).toBe('jwt-emp-123');
    expect(authSessionStore.getEmployeeActiveCompanyId()).toBe('comp-1');
    expect(authSessionStore.getPortalAccessToken()).toBeNull();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('displays API error feedback on failed employee login without setting session', async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, 'login').mockRejectedValue(
      new NormalizedApiError({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
        status: 401,
        correlationId: 'corr-login-1',
      })
    );

    renderAuthRouter('/auth/login');

    await user.type(screen.getByLabelText(/work email/i), 'wrong@addis.com');
    await user.type(screen.getByLabelText(/^password/i), 'WrongPass!123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Invalid email or password');
    expect(alert).toHaveTextContent('corr-login-1');
    expect(authSessionStore.getEmployeeAccessToken()).toBeNull();
  });

  it('logs out employee cleanly and redirects to /auth/login', async () => {
    const user = userEvent.setup();
    const logoutSpy = vi.spyOn(authService, 'logout').mockResolvedValue();

    renderAuthRouter('/', {
      employeeInitial: {
        status: 'authenticated',
        accessToken: 'jwt-emp-123',
        user: {
          id: 'u-1',
          fullName: 'Abebe Manager',
          email: 'abebe@addis.com',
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
      },
    });

    expect(await screen.findByRole('heading', { name: /platform foundation/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /user profile menu/i }));
    await user.click(screen.getByRole('menuitem', { name: /^sign out$/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /sign in to workspace/i })).toBeInTheDocument();
    });
    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(authSessionStore.getEmployeeAccessToken()).toBeNull();
  });

  it('deduplicates concurrent session restoration refresh calls and handles expired sessions', async () => {
    const refreshSpy = vi.spyOn(authService, 'refresh').mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                tokenType: 'Bearer',
                accessToken: 'restored-jwt',
                expiresInSeconds: 900,
                user: {
                  id: 'u-1',
                  fullName: 'Restored User',
                  email: 'restored@addis.com',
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
                memberships: [],
                requiresCompanySelection: false,
              }),
            20
          )
        )
    );

    function ConcurrentTrigger() {
      const { status, restoreSession } = useEmployeeAuth();
      return (
        <div>
          <span data-testid="emp-status">{status}</span>
          <button
            type="button"
            onClick={() => {
              void restoreSession();
              void restoreSession();
            }}
          >
            Trigger Duplicate Refresh
          </button>
        </div>
      );
    }

    const user = userEvent.setup();
    render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{ status: 'unauthenticated', accessToken: null }}
      >
        <ConcurrentTrigger />
      </AppProviders>
    );

    await user.click(screen.getByRole('button', { name: /trigger duplicate refresh/i }));

    await waitFor(() => {
      expect(screen.getByTestId('emp-status')).toHaveTextContent('authenticated');
    });
    expect(refreshSpy).toHaveBeenCalledTimes(1);

    // Expired session notification clears token and marks status expired
    act(() => {
      authSessionStore.notifyEmployeeSessionExpired();
    });
    await waitFor(() => {
      expect(screen.getByTestId('emp-status')).toHaveTextContent('expired');
    });
    expect(authSessionStore.getEmployeeAccessToken()).toBeNull();
  });

  it('keeps customer portal authentication and logout completely isolated from employee auth', async () => {
    const user = userEvent.setup();
    const empLoginSpy = vi.spyOn(authService, 'login');
    vi.spyOn(portalAuthService, 'login').mockResolvedValue({
      tokenType: 'Bearer',
      accessToken: 'jwt-portal-999',
      expiresInSeconds: 900,
      account: {
        id: 'cust-1',
        fullName: 'Selam Customer',
        email: 'selam@example.com',
        phoneNumber: null,
        accountStatus: 'ACTIVE',
        emailVerified: true,
      },
    });
    vi.spyOn(portalAuthService, 'listLinkedCompanies').mockResolvedValue([
      {
        companyId: 'comp-1',
        companyCode: 'ATC',
        companyName: 'Addis Tech Ltd',
        customerId: 'cust-rec-1',
        customerName: 'Selam Trading PLC',
        linkStatus: 'ACTIVE',
        linkedAt: '2026-01-01T00:00:00Z',
      },
    ]);
    const portalLogoutSpy = vi.spyOn(portalAuthService, 'logout').mockResolvedValue();

    renderAuthRouter('/portal/auth/login');

    await user.type(screen.getByLabelText(/^email/i), 'selam@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'PortalPass!123');
    await user.click(screen.getByRole('button', { name: /sign in to portal/i }));

    expect(await screen.findByRole('heading', { name: /customer portal/i })).toBeInTheDocument();
    expect(empLoginSpy).not.toHaveBeenCalled();
    expect(authSessionStore.getPortalAccessToken()).toBe('jwt-portal-999');
    expect(authSessionStore.getEmployeeAccessToken()).toBeNull();

    await user.click(screen.getByRole('button', { name: /customer account menu/i }));
    await user.click(screen.getByRole('menuitem', { name: /^sign out$/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /customer portal sign in/i })).toBeInTheDocument();
    });
    expect(portalLogoutSpy).toHaveBeenCalledTimes(1);
    expect(authSessionStore.getPortalAccessToken()).toBeNull();
  });

  it('isolates portal expired session handler from employee auth state', async () => {
    function DualContextProbe() {
      const emp = useEmployeeAuth();
      const portal = usePortalAuth();
      return (
        <div>
          <span data-testid="emp">{emp.status}</span>
          <span data-testid="portal">{portal.status}</span>
        </div>
      );
    }

    render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'emp-token',
          user: {
            id: 'u-1',
            fullName: 'Staff',
            email: 'staff@addis.com',
            phoneNumber: null,
            actorType: 'INTERNAL_USER',
            accountStatus: 'ACTIVE',
            emailVerified: true,
          },
        }}
        portalAuthInitialState={{
          status: 'authenticated',
          accessToken: 'portal-token',
          account: {
            id: 'c-1',
            fullName: 'Customer',
            email: 'c@example.com',
            phoneNumber: null,
            accountStatus: 'ACTIVE',
            emailVerified: true,
          },
        }}
      >
        <DualContextProbe />
      </AppProviders>
    );

    act(() => {
      authSessionStore.notifyPortalSessionExpired();
    });
    await waitFor(() => {
      expect(screen.getByTestId('portal')).toHaveTextContent('expired');
    });
    expect(screen.getByTestId('emp')).toHaveTextContent('authenticated');
  });

  it('prevents an in-flight session restoration from resurrecting state after logout', async () => {
    let resolveRefresh!: (val: Awaited<ReturnType<typeof authService.refresh>>) => void;
    vi.spyOn(authService, 'refresh').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRefresh = resolve;
        })
    );
    vi.spyOn(authService, 'logout').mockResolvedValue();

    function RaceProbe() {
      const { status, restoreSession, logout } = useEmployeeAuth();
      return (
        <div>
          <span data-testid="race-status">{status}</span>
          <button type="button" onClick={() => void restoreSession()}>
            Start Refresh
          </button>
          <button type="button" onClick={() => void logout()}>
            Sign Out Now
          </button>
        </div>
      );
    }

    const user = userEvent.setup();
    render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{ status: 'unauthenticated', accessToken: null }}
      >
        <RaceProbe />
      </AppProviders>
    );

    await user.click(screen.getByRole('button', { name: 'Start Refresh' }));
    await user.click(screen.getByRole('button', { name: 'Sign Out Now' }));

    await act(async () => {
      resolveRefresh({
        tokenType: 'Bearer',
        accessToken: 'stale-restored-jwt',
        expiresInSeconds: 900,
        user: {
          id: 'u-1',
          fullName: 'User',
          email: 'user@addis.com',
          phoneNumber: null,
          actorType: 'INTERNAL_USER',
          accountStatus: 'ACTIVE',
          emailVerified: true,
        },
        activeCompany: null,
        memberships: [],
        requiresCompanySelection: true,
      });
      await Promise.resolve();
    });

    expect(screen.getByTestId('race-status')).toHaveTextContent('unauthenticated');
    expect(authSessionStore.getEmployeeAccessToken()).toBeNull();
  });
});

