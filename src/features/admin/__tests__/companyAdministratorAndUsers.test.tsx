import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { PERMISSIONS } from '../../../config/permissions';
import { appRoutes } from '../../../routes/router';
import { authSessionStore } from '../../../services/authSessionStore';
import * as healthService from '../../../services/healthService';
import { organizationService } from '../../../services/organizationService';
import { userManagementService } from '../../../services/userManagementService';
import { createTestQueryClient } from '../../../test/test-utils';

function renderAtRoute(
  initialEntry: string,
  employeeInitial: Parameters<typeof AppProviders>[0]['employeeAuthInitialState']
) {
  const queryClient = createTestQueryClient();
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });

  return render(
    <AppProviders
      queryClient={queryClient}
      disableAutoRestore
      employeeAuthInitialState={employeeInitial}
    >
      <RouterProvider router={router} />
    </AppProviders>
  );
}

describe('Company Owner Creates & Assigns Company Administrator', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    authSessionStore.resetAllForTest();
    vi.spyOn(organizationService, 'getHierarchy').mockResolvedValue([]);
    vi.spyOn(healthService, 'fetchSystemHealth').mockResolvedValue({
      success: true,
      message: 'OK',
      timestamp: '2026-12-22T12:00:00Z',
      errors: null,
      data: {
        application: 'Enterprise Inventory',
        status: 'UP',
        databaseStatus: 'UP',
        defaultCurrency: 'ETB',
        checkedAt: '2026-12-22T12:00:00Z',
      },
    });
  });

  it('allows a Company Owner on /admin/users to create and assign a Company Administrator to an existing company', async () => {
    const user = userEvent.setup();

    vi.spyOn(userManagementService, 'listUsers').mockResolvedValue({
      items: [
        {
          userId: 'owner-1',
          membershipId: 'mem-owner-1',
          companyId: 'comp-1',
          fullName: 'Selam Owner',
          email: 'selam@acme.et',
          phoneNumber: null,
          accountStatus: 'ACTIVE',
          membershipStatus: 'ACTIVE',
          roles: ['COMPANY_OWNER'],
          lastLoginAt: null,
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });
    vi.spyOn(userManagementService, 'listInvitations').mockResolvedValue([]);
    vi.spyOn(userManagementService, 'listRoles').mockResolvedValue([
      {
        id: 'role-admin-id',
        companyId: null,
        roleCode: 'COMPANY_ADMINISTRATOR',
        roleName: 'Company Administrator',
        description: 'Full company management',
        roleScope: 'COMPANY',
        systemDefined: true,
        status: 'ACTIVE',
        permissions: [PERMISSIONS.USER_VIEW, PERMISSIONS.USER_MANAGE],
      },
    ]);

    const createAdminSpy = vi
      .spyOn(userManagementService, 'createCompanyAdministrator')
      .mockResolvedValue({
        userId: 'admin-new-1',
        membershipId: 'mem-admin-new-1',
        companyId: 'comp-2',
        fullName: 'Hana Tesfaye',
        email: 'hana@beta.et',
        phoneNumber: '+251911223344',
        accountStatus: 'ACTIVE',
        membershipStatus: 'ACTIVE',
        roles: ['COMPANY_ADMINISTRATOR'],
        lastLoginAt: null,
      });

    renderAtRoute('/admin/users', {
      status: 'authenticated',
      accessToken: 'jwt-owner',
      user: {
        id: 'owner-1',
        fullName: 'Selam Owner',
        email: 'selam@acme.et',
        phoneNumber: null,
        actorType: 'INTERNAL_USER',
        accountStatus: 'ACTIVE',
        emailVerified: true,
        companyOwner: true,
      },
      activeCompany: {
        companyId: 'comp-1',
        companyCode: 'ACME',
        companyName: 'Acme Trading PLC',
        membershipId: 'mem-owner-1',
        roles: ['COMPANY_OWNER'],
        permissions: [
          PERMISSIONS.USER_VIEW,
          PERMISSIONS.USER_MANAGE,
          PERMISSIONS.USER_INVITE,
          PERMISSIONS.ROLE_VIEW,
          PERMISSIONS.ROLE_MANAGE,
        ],
        companyWideLocationAccess: true,
        allowedBranchIds: [],
        allowedWarehouseIds: [],
      },
      memberships: [
        {
          membershipId: 'mem-owner-1',
          companyId: 'comp-1',
          companyCode: 'ACME',
          companyName: 'Acme Trading PLC',
          companyStatus: 'ACTIVE',
          membershipStatus: 'ACTIVE',
          joinedAt: '2026-12-01T10:00:00Z',
          roles: ['COMPANY_OWNER'],
        },
        {
          membershipId: 'mem-owner-2',
          companyId: 'comp-2',
          companyCode: 'BETA',
          companyName: 'Beta Distributors PLC',
          companyStatus: 'ACTIVE',
          membershipStatus: 'ACTIVE',
          joinedAt: '2026-12-10T10:00:00Z',
          roles: ['COMPANY_OWNER'],
        },
      ],
      permissions: [
        PERMISSIONS.USER_VIEW,
        PERMISSIONS.USER_MANAGE,
        PERMISSIONS.USER_INVITE,
        PERMISSIONS.ROLE_VIEW,
        PERMISSIONS.ROLE_MANAGE,
      ],
      requiresCompanySelection: false,
    });

    expect(await screen.findByRole('heading', { name: /users & administrators/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create company administrator/i }));
    const dialog = await screen.findByRole('dialog');

    await user.selectOptions(within(dialog).getByLabelText(/target company/i), 'comp-2');
    await user.type(within(dialog).getByLabelText(/full name/i), 'Hana Tesfaye');
    await user.type(within(dialog).getByLabelText(/work email/i), 'hana@beta.et');
    await user.type(within(dialog).getByLabelText(/phone number/i), '+251911223344');
    await user.type(
      within(dialog).getByLabelText(/^initial password/i, { selector: 'input' }),
      'AdminPass!2026'
    );
    await user.type(within(dialog).getByLabelText(/^confirm password/i), 'AdminPass!2026');

    await user.click(within(dialog).getByRole('button', { name: /create & assign administrator/i }));

    await waitFor(() => {
      expect(createAdminSpy).toHaveBeenCalledWith('comp-2', {
        fullName: 'Hana Tesfaye',
        email: 'hana@beta.et',
        phoneNumber: '+251911223344',
        initialPassword: 'AdminPass!2026',
        sendActivationToken: false,
      });
    });
  });

  it('hides the Create Company Administrator button for non-owner Company Administrators', async () => {
    vi.spyOn(userManagementService, 'listUsers').mockResolvedValue({
      items: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
    });
    vi.spyOn(userManagementService, 'listInvitations').mockResolvedValue([]);
    vi.spyOn(userManagementService, 'listRoles').mockResolvedValue([]);

    renderAtRoute('/admin/users', {
      status: 'authenticated',
      accessToken: 'jwt-admin',
      user: {
        id: 'admin-1',
        fullName: 'Existing Admin',
        email: 'admin@acme.et',
        phoneNumber: null,
        actorType: 'INTERNAL_USER',
        accountStatus: 'ACTIVE',
        emailVerified: true,
        companyOwner: false,
      },
      activeCompany: {
        companyId: 'comp-1',
        companyCode: 'ACME',
        companyName: 'Acme Trading PLC',
        membershipId: 'mem-admin-1',
        roles: ['COMPANY_ADMINISTRATOR'],
        permissions: [PERMISSIONS.USER_VIEW, PERMISSIONS.USER_MANAGE, PERMISSIONS.ROLE_VIEW],
        companyWideLocationAccess: true,
        allowedBranchIds: [],
        allowedWarehouseIds: [],
      },
      memberships: [
        {
          membershipId: 'mem-admin-1',
          companyId: 'comp-1',
          companyCode: 'ACME',
          companyName: 'Acme Trading PLC',
          companyStatus: 'ACTIVE',
          membershipStatus: 'ACTIVE',
          joinedAt: '2026-12-01T10:00:00Z',
          roles: ['COMPANY_ADMINISTRATOR'],
        },
      ],
      permissions: [PERMISSIONS.USER_VIEW, PERMISSIONS.USER_MANAGE, PERMISSIONS.ROLE_VIEW],
      requiresCompanySelection: false,
    });

    expect(await screen.findByRole('heading', { name: /users & administrators/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /create company administrator/i })).not.toBeInTheDocument();
  });
});

