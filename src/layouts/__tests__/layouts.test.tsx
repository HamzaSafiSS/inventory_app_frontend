import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../app/providers';
import { PERMISSIONS } from '../../config/permissions';
import { appRoutes } from '../../routes/router';
import { authSessionStore } from '../../services/authSessionStore';
import * as healthService from '../../services/healthService';
import { organizationService } from '../../services/organizationService';
import { portalService } from '../../services/portalService';
import { createTestQueryClient } from '../../test/test-utils';

function renderAtRoute(
  initialEntry: string,
  options: {
    actorType?: 'INTERNAL_USER' | 'SUPER_ADMIN';
    permissions?: string[];
    roles?: string[];
  } = {}
) {
  const queryClient = createTestQueryClient();
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });

  const actorType = options.actorType ?? 'INTERNAL_USER';
  const roles = options.roles ?? ['COMPANY_OWNER'];
  const permissions =
    options.permissions ??
    (actorType === 'SUPER_ADMIN'
      ? [
          PERMISSIONS.PLATFORM_COMPANY_VIEW,
          PERMISSIONS.PLATFORM_USER_VIEW,
          PERMISSIONS.PLATFORM_AUDIT_VIEW,
          PERMISSIONS.PLATFORM_BACKGROUND_JOB_VIEW,
        ]
      : [
          PERMISSIONS.COMPANY_VIEW,
          PERMISSIONS.PRODUCT_VIEW,
          PERMISSIONS.INVENTORY_VIEW,
          PERMISSIONS.ORDER_VIEW,
        ]);

  return render(
    <AppProviders
      queryClient={queryClient}
      disableAutoRestore
      employeeAuthInitialState={{
        status: 'authenticated',
        accessToken: 'test-token',
        user: {
          id: 'u-1',
          fullName: actorType === 'SUPER_ADMIN' ? 'Root Admin' : 'Workspace User',
          email: 'user@example.com',
          phoneNumber: null,
          actorType,
          accountStatus: 'ACTIVE',
          emailVerified: true,
        },
        activeCompany:
          actorType === 'SUPER_ADMIN'
            ? null
            : {
                companyId: 'comp-1',
                companyCode: 'ATC',
                companyName: 'Addis Tech Ltd',
                membershipId: 'mem-1',
                roles,
                permissions,
                companyWideLocationAccess: true,
                allowedBranchIds: [],
                allowedWarehouseIds: [],
              },
        memberships:
          actorType === 'SUPER_ADMIN'
            ? []
            : [
                {
                  membershipId: 'mem-1',
                  companyId: 'comp-1',
                  companyCode: 'ATC',
                  companyName: 'Addis Tech Ltd',
                  companyStatus: 'ACTIVE',
                  membershipStatus: 'ACTIVE',
                  joinedAt: '2026-01-01T00:00:00Z',
                  roles,
                },
              ],
        permissions,
        requiresCompanySelection: false,
      }}
      portalAuthInitialState={{
        status: 'authenticated',
        accessToken: 'portal-token',
        account: {
          id: 'cust-1',
          fullName: 'Selamawit',
          email: 'selam@example.com',
          phoneNumber: null,
          accountStatus: 'ACTIVE',
          emailVerified: true,
        },
        linkedCompanies: [],
        selectedCompanyId: null,
      }}
    >
      <RouterProvider router={router} />
    </AppProviders>
  );
}

describe('Phase 15.2/15.3 Application Layouts & Route Isolation', () => {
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

  it('supports Employee Workspace sidebar expand/collapse and mobile drawer without portal/platform links', async () => {
    const user = userEvent.setup();
    renderAtRoute('/');

    expect(await screen.findByText('ETB')).toBeInTheDocument();
    expect(screen.getAllByText('Addis Tech Ltd').length).toBeGreaterThanOrEqual(1);

    const sidebar = document.querySelector('aside');
    expect(sidebar).toHaveAttribute('data-collapsed', 'false');
    expect(within(sidebar!).getByText('Enterprise Inventory')).toBeInTheDocument();
    expect(within(sidebar!).getByText('COMPANY_OWNER')).toBeInTheDocument();

    const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
    expect(collapseButton).toHaveAttribute('aria-expanded', 'true');
    await user.click(collapseButton);

    expect(sidebar).toHaveAttribute('data-collapsed', 'true');
    expect(within(sidebar!).queryByText('COMPANY_OWNER')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /expand sidebar/i })).toHaveAttribute(
      'aria-expanded',
      'false'
    );

    await user.click(screen.getByRole('button', { name: /open workspace navigation/i }));
    const drawer = screen.getByRole('dialog');
    expect(drawer).toBeInTheDocument();
    expect(within(drawer).getByText('COMPANY_OWNER')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /employee workspace mobile navigation/i })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    const hrefs = screen.getAllByRole('link').map((el) => el.getAttribute('href') ?? '');
    expect(hrefs.some((href) => href.startsWith('/portal'))).toBe(false);
    expect(hrefs.some((href) => href.startsWith('/platform'))).toBe(false);
  });

  it('displays non-owner and multiple company roles under Enterprise Inventory in the top-left sidebar', async () => {
    renderAtRoute('/', { roles: ['WAREHOUSE_STAFF', 'SALES_STAFF_CASHIER'] });

    const sidebar = document.querySelector('aside');
    expect(sidebar).not.toBeNull();
    expect(within(sidebar!).getByText('Enterprise Inventory')).toBeInTheDocument();
    expect(within(sidebar!).getByText('WAREHOUSE_STAFF, SALES_STAFF_CASHIER')).toBeInTheDocument();
  });

  it('renders distinct Platform Administration layout under /platform/* isolated from employee and portal routes', async () => {
    const user = userEvent.setup();
    renderAtRoute('/platform', { actorType: 'SUPER_ADMIN' });

    const sidebar = document.querySelector('aside');
    expect(sidebar).not.toBeNull();
    expect(within(sidebar!).getByText('SUPER_ADMINISTRATOR')).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: /platform administration/i })).toBeInTheDocument();
    expect(screen.getByText('PLATFORM ADMINISTRATION MODE')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /open platform navigation/i }));
    expect(
      screen.getByRole('navigation', { name: /platform administration mobile navigation/i })
    ).toBeInTheDocument();
    await user.keyboard('{Escape}');

    const hrefs = screen.getAllByRole('link').map((el) => el.getAttribute('href') ?? '');
    expect(hrefs.some((href) => href === '/')).toBe(false);
    expect(hrefs.some((href) => href.startsWith('/portal'))).toBe(false);
    expect(hrefs.some((href) => href.startsWith('/platform'))).toBe(true);
  });

  it('renders isolated Customer Portal layout under /portal/* without employee links, catalog, or returns', async () => {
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
    const user = userEvent.setup();
    renderAtRoute('/portal');

    expect(screen.getByRole('heading', { name: /customer portal/i })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo', { name: /customer portal footer/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /open customer portal menu/i }));
    expect(
      screen.getByRole('navigation', { name: /customer portal mobile navigation/i })
    ).toBeInTheDocument();
    await user.keyboard('{Escape}');

    const hrefs = screen.getAllByRole('link').map((el) => el.getAttribute('href') ?? '');
    expect(hrefs.some((href) => href === '/')).toBe(false);
    expect(hrefs.some((href) => href.startsWith('/platform'))).toBe(false);
    expect(hrefs.some((href) => href.includes('catalog'))).toBe(false);
    expect(hrefs.some((href) => href.includes('returns'))).toBe(false);
  });
});
