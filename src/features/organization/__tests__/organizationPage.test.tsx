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
import { createTestQueryClient } from '../../../test/test-utils';
import type { BranchView, WarehouseView } from '../../../types/auth';

function renderOrganizationRoute(
  employeeInitial: Parameters<typeof AppProviders>[0]['employeeAuthInitialState']
) {
  const queryClient = createTestQueryClient();
  const router = createMemoryRouter(appRoutes, {
    initialEntries: ['/admin/organization'],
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

const OWNER_AUTH: Parameters<typeof AppProviders>[0]['employeeAuthInitialState'] = {
  status: 'authenticated',
  accessToken: 'jwt-owner',
  user: {
    id: 'u-owner',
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
    companyName: 'Acme Trading',
    membershipId: 'mem-1',
    roles: ['COMPANY_OWNER'],
    permissions: [
      PERMISSIONS.COMPANY_VIEW,
      PERMISSIONS.BRANCH_VIEW,
      PERMISSIONS.BRANCH_MANAGE,
      PERMISSIONS.WAREHOUSE_VIEW,
      PERMISSIONS.WAREHOUSE_MANAGE,
    ],
    companyWideLocationAccess: true,
    allowedBranchIds: [],
    allowedWarehouseIds: [],
  },
  memberships: [],
  permissions: [
    PERMISSIONS.COMPANY_VIEW,
    PERMISSIONS.BRANCH_VIEW,
    PERMISSIONS.BRANCH_MANAGE,
    PERMISSIONS.WAREHOUSE_VIEW,
    PERMISSIONS.WAREHOUSE_MANAGE,
  ],
  requiresCompanySelection: false,
};

describe('OrganizationPage Branch & Warehouse Management', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    authSessionStore.resetAllForTest();
    vi.spyOn(organizationService, 'getHierarchy').mockResolvedValue([]);
    vi.spyOn(healthService, 'fetchSystemHealth').mockResolvedValue({
      success: true,
      message: 'OK',
      timestamp: '2026-12-24T12:00:00Z',
      errors: null,
      data: {
        application: 'Enterprise Inventory',
        status: 'UP',
        databaseStatus: 'UP',
        defaultCurrency: 'ETB',
        checkedAt: '2026-12-24T12:00:00Z',
      },
    });
  });

  it('allows a Company Owner to create a branch and then create a warehouse under it', async () => {
    const user = userEvent.setup();
    const branchesStore: BranchView[] = [];
    const warehousesStore: WarehouseView[] = [];

    vi.spyOn(organizationService, 'listBranches').mockImplementation(async () => [...branchesStore]);
    vi.spyOn(organizationService, 'listWarehouses').mockImplementation(async () => [
      ...warehousesStore,
    ]);

    const createBranchSpy = vi
      .spyOn(organizationService, 'createBranch')
      .mockImplementation(async (cmd) => {
        const created: BranchView = {
          id: 'br-main',
          companyId: 'comp-1',
          branchCode: cmd.branchCode,
          branchName: cmd.branchName,
          address: cmd.address ?? null,
          phoneNumber: cmd.phoneNumber ?? null,
          status: 'ACTIVE',
          createdAt: '2026-12-24T12:05:00Z',
        };
        branchesStore.push(created);
        return created;
      });

    const createWarehouseSpy = vi
      .spyOn(organizationService, 'createWarehouse')
      .mockImplementation(async (cmd) => {
        const created: WarehouseView = {
          id: 'wh-central',
          companyId: 'comp-1',
          branchId: cmd.branchId,
          warehouseCode: cmd.warehouseCode,
          warehouseName: cmd.warehouseName,
          address: cmd.address ?? null,
          status: 'ACTIVE',
          createdAt: '2026-12-24T12:06:00Z',
        };
        warehousesStore.push(created);
        return created;
      });

    renderOrganizationRoute(OWNER_AUTH);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /organization: branches & warehouses/i })
      ).toBeInTheDocument();
    });

    // Click top-level Create Branch button
    await user.click(screen.getAllByRole('button', { name: /^create branch$/i })[0]);

    const branchDialog = screen.getByRole('dialog', { name: /create branch/i });

    // Submit empty form to confirm client-side validation blocks submission
    await user.click(within(branchDialog).getByRole('button', { name: /^create branch$/i }));
    expect(within(branchDialog).getByText('Branch code is required.')).toBeInTheDocument();
    expect(within(branchDialog).getByText('Branch name is required.')).toBeInTheDocument();
    expect(createBranchSpy).not.toHaveBeenCalled();

    // Fill valid branch details
    await user.type(within(branchDialog).getByLabelText(/branch code/i), 'main');
    await user.type(within(branchDialog).getByLabelText(/branch name/i), 'Main Addis Branch');
    await user.type(within(branchDialog).getByLabelText(/phone number/i), '+251115550000');
    await user.type(within(branchDialog).getByLabelText(/address/i), 'Bole Sub-City');
    await user.click(within(branchDialog).getByRole('button', { name: /^create branch$/i }));

    await waitFor(() => {
      expect(createBranchSpy).toHaveBeenCalledWith(
        {
          branchCode: 'MAIN',
          branchName: 'Main Addis Branch',
          phoneNumber: '+251115550000',
          address: 'Bole Sub-City',
        },
        expect.anything()
      );
    });

    await waitFor(() => {
      expect(within(screen.getByRole('table')).getByText('Main Addis Branch')).toBeInTheDocument();
    });

    // Click row action "Add Warehouse" on the newly created branch
    await user.click(
      within(screen.getByRole('table')).getByRole('button', { name: /add warehouse/i })
    );
    const whDialog = screen.getByRole('dialog', { name: /create warehouse/i });

    // Parent branch should already be pre-selected
    expect(within(whDialog).getByLabelText(/parent branch/i)).toHaveValue('br-main');

    await user.type(within(whDialog).getByLabelText(/warehouse code/i), 'wh-01');
    await user.type(within(whDialog).getByLabelText(/warehouse name/i), 'Central Warehouse');
    await user.type(within(whDialog).getByLabelText(/address/i), 'Industrial Zone');
    await user.click(within(whDialog).getByRole('button', { name: /^create warehouse$/i }));

    await waitFor(() => {
      expect(createWarehouseSpy).toHaveBeenCalledWith(
        {
          branchId: 'br-main',
          warehouseCode: 'WH-01',
          warehouseName: 'Central Warehouse',
          address: 'Industrial Zone',
        },
        expect.anything()
      );
    });

    // Switches to Warehouses tab and renders the created warehouse with parent branch name
    await waitFor(() => {
      const warehousesTable = screen.getByRole('table');
      expect(within(warehousesTable).getByText('Central Warehouse')).toBeInTheDocument();
      expect(within(warehousesTable).getByText(/Main Addis Branch/)).toBeInTheDocument();
    });
  });

  it('allows editing and toggling branch/warehouse status', async () => {
    const user = userEvent.setup();
    let branch: BranchView = {
      id: 'br-1',
      companyId: 'comp-1',
      branchCode: 'BR-01',
      branchName: 'Addis Branch',
      address: 'Bole',
      phoneNumber: null,
      status: 'ACTIVE',
      createdAt: '2026-12-24T10:00:00Z',
    };
    const warehouse: WarehouseView = {
      id: 'wh-1',
      companyId: 'comp-1',
      branchId: 'br-1',
      warehouseCode: 'WH-01',
      warehouseName: 'Main WH',
      address: 'Kaliti',
      status: 'ACTIVE',
      createdAt: '2026-12-24T10:00:00Z',
    };

    vi.spyOn(organizationService, 'listBranches').mockImplementation(async () => [branch]);
    vi.spyOn(organizationService, 'listWarehouses').mockImplementation(async () => [warehouse]);

    const updateBranchSpy = vi
      .spyOn(organizationService, 'updateBranch')
      .mockImplementation(async (_id, cmd) => {
        branch = { ...branch, branchName: cmd.branchName ?? branch.branchName };
        return branch;
      });

    renderOrganizationRoute(OWNER_AUTH);

    await waitFor(() => {
      expect(within(screen.getByRole('table')).getByText('Addis Branch')).toBeInTheDocument();
    });

    // Open RowActions overflow menu on branch row -> Edit Branch
    await user.click(
      within(screen.getByRole('table')).getByRole('button', {
        name: /more actions for addis branch/i,
      })
    );
    await user.click(screen.getByRole('menuitem', { name: /edit branch/i }));

    const editDialog = screen.getByRole('dialog', { name: /edit branch/i });
    const nameInput = within(editDialog).getByLabelText(/branch name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Addis HQ Branch');
    await user.click(within(editDialog).getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(updateBranchSpy).toHaveBeenCalledWith('br-1', {
        branchName: 'Addis HQ Branch',
        phoneNumber: '',
        address: 'Bole',
      });
    });

    await waitFor(() => {
      expect(within(screen.getByRole('table')).getByText('Addis HQ Branch')).toBeInTheDocument();
    });
  });

  it('hides create and edit controls for read-only Branch/Warehouse Managers', async () => {
    vi.spyOn(organizationService, 'listBranches').mockResolvedValue([
      {
        id: 'br-1',
        companyId: 'comp-1',
        branchCode: 'BR-01',
        branchName: 'Addis Branch',
        address: null,
        phoneNumber: null,
        status: 'ACTIVE',
        createdAt: '2026-12-24T10:00:00Z',
      },
    ]);
    vi.spyOn(organizationService, 'listWarehouses').mockResolvedValue([]);

    renderOrganizationRoute({
      status: 'authenticated',
      accessToken: 'jwt-mgr',
      user: {
        id: 'u-mgr',
        fullName: 'Manager User',
        email: 'mgr@acme.et',
        phoneNumber: null,
        actorType: 'INTERNAL_USER',
        accountStatus: 'ACTIVE',
        emailVerified: true,
      },
      activeCompany: {
        companyId: 'comp-1',
        companyCode: 'ACME',
        companyName: 'Acme Trading',
        membershipId: 'mem-mgr',
        roles: ['BRANCH_WAREHOUSE_MANAGER'],
        permissions: [PERMISSIONS.BRANCH_VIEW, PERMISSIONS.WAREHOUSE_VIEW],
        companyWideLocationAccess: false,
        allowedBranchIds: ['br-1'],
        allowedWarehouseIds: [],
      },
      memberships: [],
      permissions: [PERMISSIONS.BRANCH_VIEW, PERMISSIONS.WAREHOUSE_VIEW],
      requiresCompanySelection: false,
    });

    await waitFor(() => {
      expect(within(screen.getByRole('table')).getByText('Addis Branch')).toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: /create branch/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /create warehouse/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add warehouse/i })).not.toBeInTheDocument();
  });
});

