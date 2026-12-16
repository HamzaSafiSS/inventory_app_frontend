import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { PERMISSIONS } from '../../../config/permissions';
import { organizationService } from '../../../services/organizationService';
import { createTestQueryClient } from '../../../test/test-utils';
import { useEmployeeAuth } from '../../authentication/EmployeeAuthContext';
import { useLocationScope } from '../LocationContext';
import { LocationSelector } from '../LocationSelector';

const HIERARCHY_ATC = [
  {
    branch: {
      id: 'br-addis',
      companyId: 'comp-atc',
      branchCode: 'BR-ADD',
      branchName: 'Addis Branch',
      address: null,
      phoneNumber: null,
      status: 'ACTIVE',
      createdAt: '2026-01-01T00:00:00Z',
    },
    warehouses: [
      {
        id: 'wh-addis-1',
        companyId: 'comp-atc',
        branchId: 'br-addis',
        warehouseCode: 'WH-A1',
        warehouseName: 'Addis Main WH',
        address: null,
        status: 'ACTIVE',
        createdAt: '2026-01-01T00:00:00Z',
      },
      {
        id: 'wh-addis-2',
        companyId: 'comp-atc',
        branchId: 'br-addis',
        warehouseCode: 'WH-A2',
        warehouseName: 'Bole Sub WH',
        address: null,
        status: 'ACTIVE',
        createdAt: '2026-01-01T00:00:00Z',
      },
    ],
  },
  {
    branch: {
      id: 'br-adama',
      companyId: 'comp-atc',
      branchCode: 'BR-ADM',
      branchName: 'Adama Branch',
      address: null,
      phoneNumber: null,
      status: 'ACTIVE',
      createdAt: '2026-01-01T00:00:00Z',
    },
    warehouses: [
      {
        id: 'wh-adama-1',
        companyId: 'comp-atc',
        branchId: 'br-adama',
        warehouseCode: 'WH-D1',
        warehouseName: 'Adama Hub WH',
        address: null,
        status: 'ACTIVE',
        createdAt: '2026-01-01T00:00:00Z',
      },
    ],
  },
];

describe('Phase 15.3 Branch & Warehouse Location Context', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces branch-to-warehouse hierarchy consistency and rejects unauthorized warehouse selection', async () => {
    const user = userEvent.setup();
    vi.spyOn(organizationService, 'getHierarchy').mockResolvedValue(HIERARCHY_ATC);

    function ScopeHarness() {
      const scope = useLocationScope();
      return (
        <div>
          <LocationSelector />
          <span data-testid="sel-branch">{scope.selectedBranchId ?? 'none'}</span>
          <span data-testid="sel-wh">{scope.selectedWarehouseId ?? 'none'}</span>
          <button type="button" onClick={() => scope.setSelectedWarehouseId('unauthorized-wh')}>
            Try Unauthorized WH
          </button>
        </div>
      );
    }

    render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'jwt-mgr',
          user: {
            id: 'u-1',
            fullName: 'Manager',
            email: 'mgr@atc.com',
            phoneNumber: null,
            actorType: 'INTERNAL_USER',
            accountStatus: 'ACTIVE',
            emailVerified: true,
          },
          activeCompany: {
            companyId: 'comp-atc',
            companyCode: 'ATC',
            companyName: 'Addis Tech Ltd',
            membershipId: 'mem-1',
            roles: ['BRANCH_WAREHOUSE_MANAGER'],
            permissions: [PERMISSIONS.BRANCH_VIEW, PERMISSIONS.WAREHOUSE_VIEW],
            companyWideLocationAccess: false,
            allowedBranchIds: ['br-addis', 'br-adama'],
            allowedWarehouseIds: ['wh-addis-1', 'wh-addis-2', 'wh-adama-1'],
          },
          memberships: [],
          permissions: [PERMISSIONS.BRANCH_VIEW, PERMISSIONS.WAREHOUSE_VIEW],
          requiresCompanySelection: false,
        }}
      >
        <ScopeHarness />
      </AppProviders>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /select branch and warehouse scope/i })).toHaveTextContent(
        'Assigned: 3 WH'
      );
    });

    await user.click(screen.getByRole('button', { name: /select branch and warehouse scope/i }));
    await user.selectOptions(screen.getByLabelText(/filter by branch/i), 'br-addis');
    expect(screen.getByTestId('sel-branch')).toHaveTextContent('br-addis');

    // Only Addis warehouses should appear under Addis Branch
    const whOptions = Array.from(
      (screen.getByLabelText(/filter by warehouse/i) as HTMLSelectElement).options
    ).map((opt) => opt.value);
    expect(whOptions).toEqual(['', 'wh-addis-1', 'wh-addis-2']);

    await user.selectOptions(screen.getByLabelText(/filter by warehouse/i), 'wh-addis-2');
    expect(screen.getByTestId('sel-wh')).toHaveTextContent('wh-addis-2');

    // Switching branch to Adama clears incompatible Addis warehouse
    await user.selectOptions(screen.getByLabelText(/filter by branch/i), 'br-adama');
    expect(screen.getByTestId('sel-wh')).toHaveTextContent('none');

    // Attempting to select an unauthorized warehouse ID is ignored
    await user.click(screen.getByRole('button', { name: /try unauthorized wh/i }));
    expect(screen.getByTestId('sel-wh')).toHaveTextContent('none');
  });

  it('flags zero assigned operational scope without throwing 403 and skips location fetch for Cashier without location permissions', async () => {
    const hierarchySpy = vi.spyOn(organizationService, 'getHierarchy').mockResolvedValue([]);

    function ZeroScopeProbe() {
      const scope = useLocationScope();
      return (
        <div>
          <LocationSelector />
          <span data-testid="zero">{String(scope.hasZeroAssignedLocations)}</span>
          <span data-testid="supported">{String(scope.locationAccessSupported)}</span>
        </div>
      );
    }

    const { rerender } = render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'jwt-wh',
          user: {
            id: 'u-2',
            fullName: 'WH Staff',
            email: 'wh@atc.com',
            phoneNumber: null,
            actorType: 'INTERNAL_USER',
            accountStatus: 'ACTIVE',
            emailVerified: true,
          },
          activeCompany: {
            companyId: 'comp-atc',
            companyCode: 'ATC',
            companyName: 'Addis Tech Ltd',
            membershipId: 'mem-2',
            roles: ['WAREHOUSE_STAFF'],
            permissions: [PERMISSIONS.WAREHOUSE_VIEW, PERMISSIONS.INVENTORY_VIEW],
            companyWideLocationAccess: false,
            allowedBranchIds: [],
            allowedWarehouseIds: [],
          },
          memberships: [],
          permissions: [PERMISSIONS.WAREHOUSE_VIEW, PERMISSIONS.INVENTORY_VIEW],
          requiresCompanySelection: false,
        }}
      >
        <ZeroScopeProbe />
      </AppProviders>
    );

    await waitFor(() => {
      expect(screen.getByTestId('zero')).toHaveTextContent('true');
    });
    expect(hierarchySpy).toHaveBeenCalledTimes(1);

    // Cashier lacks WAREHOUSE_VIEW/BRANCH_VIEW/COMPANY_VIEW -> does not fetch hierarchy
    hierarchySpy.mockClear();
    rerender(
      <AppProviders
        key="cashier-provider"
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'jwt-cashier',
          user: {
            id: 'u-3',
            fullName: 'Cashier',
            email: 'cashier@atc.com',
            phoneNumber: null,
            actorType: 'INTERNAL_USER',
            accountStatus: 'ACTIVE',
            emailVerified: true,
          },
          activeCompany: {
            companyId: 'comp-atc',
            companyCode: 'ATC',
            companyName: 'Addis Tech Ltd',
            membershipId: 'mem-3',
            roles: ['SALES_STAFF_CASHIER'],
            permissions: [PERMISSIONS.ORDER_VIEW, PERMISSIONS.PAYMENT_VIEW],
            companyWideLocationAccess: false,
            allowedBranchIds: [],
            allowedWarehouseIds: [],
          },
          memberships: [],
          permissions: [PERMISSIONS.ORDER_VIEW, PERMISSIONS.PAYMENT_VIEW],
          requiresCompanySelection: false,
        }}
      >
        <ZeroScopeProbe />
      </AppProviders>
    );

    expect(screen.getByTestId('supported')).toHaveTextContent('false');
    expect(hierarchySpy).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('button', { name: /select branch and warehouse scope/i })
    ).not.toBeInTheDocument();
  });

  it('resets selected branch and warehouse context when active company changes', async () => {
    const user = userEvent.setup();
    vi.spyOn(organizationService, 'getHierarchy').mockResolvedValue(HIERARCHY_ATC);

    const { authService } = await import('../../../services/authService');
    vi.spyOn(authService, 'switchActiveCompany').mockResolvedValue({
      tokenType: 'Bearer',
      accessToken: 'jwt-rvd',
      expiresInSeconds: 900,
      user: {
        id: 'u-1',
        fullName: 'Owner',
        email: 'owner@atc.com',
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
        roles: ['COMPANY_OWNER'],
        permissions: [PERMISSIONS.BRANCH_VIEW, PERMISSIONS.WAREHOUSE_VIEW],
        companyWideLocationAccess: true,
        allowedBranchIds: [],
        allowedWarehouseIds: [],
      },
      memberships: [],
      requiresCompanySelection: false,
    });

    function SwitchAndScopeProbe() {
      const { switchCompany } = useEmployeeAuth();
      const scope = useLocationScope();
      return (
        <div>
          <span data-testid="wh-id">{scope.selectedWarehouseId ?? 'none'}</span>
          <button type="button" onClick={() => scope.setSelectedWarehouseId('wh-addis-1')}>
            Select Addis WH
          </button>
          <button type="button" onClick={() => void switchCompany('comp-rvd')}>
            Switch to RVD
          </button>
        </div>
      );
    }

    render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'jwt-atc',
          user: {
            id: 'u-1',
            fullName: 'Owner',
            email: 'owner@atc.com',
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
            permissions: [PERMISSIONS.BRANCH_VIEW, PERMISSIONS.WAREHOUSE_VIEW],
            companyWideLocationAccess: true,
            allowedBranchIds: [],
            allowedWarehouseIds: [],
          },
          memberships: [],
          permissions: [PERMISSIONS.BRANCH_VIEW, PERMISSIONS.WAREHOUSE_VIEW],
          requiresCompanySelection: false,
        }}
      >
        <SwitchAndScopeProbe />
      </AppProviders>
    );

    await waitFor(() => expect(organizationService.getHierarchy).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole('button', { name: 'Select Addis WH' }));
    expect(screen.getByTestId('wh-id')).toHaveTextContent('wh-addis-1');

    await user.click(screen.getByRole('button', { name: 'Switch to RVD' }));
    await waitFor(() => {
      expect(screen.getByTestId('wh-id')).toHaveTextContent('none');
    });
  });

  it('rejects cross-company or mismatched-branch location records from hierarchy data', async () => {
    vi.spyOn(organizationService, 'getHierarchy').mockResolvedValue([
      ...HIERARCHY_ATC,
      {
        branch: {
          id: 'br-foreign',
          companyId: 'comp-other',
          branchCode: 'BR-OTH',
          branchName: 'Foreign Company Branch',
          address: null,
          phoneNumber: null,
          status: 'ACTIVE',
          createdAt: '2026-01-01T00:00:00Z',
        },
        warehouses: [
          {
            id: 'wh-foreign',
            companyId: 'comp-other',
            branchId: 'br-foreign',
            warehouseCode: 'WH-OTH',
            warehouseName: 'Foreign WH',
            address: null,
            status: 'ACTIVE',
            createdAt: '2026-01-01T00:00:00Z',
          },
        ],
      },
      {
        branch: HIERARCHY_ATC[0].branch,
        warehouses: [
          {
            id: 'wh-cross-branch',
            companyId: 'comp-atc',
            branchId: 'br-adama',
            warehouseCode: 'WH-BAD',
            warehouseName: 'Mismatched Branch WH',
            address: null,
            status: 'ACTIVE',
            createdAt: '2026-01-01T00:00:00Z',
          },
        ],
      },
    ]);

    function BoundaryProbe() {
      const scope = useLocationScope();
      return (
        <div>
          <span data-testid="branch-ids">{scope.branches.map((b) => b.id).join(',')}</span>
          <span data-testid="wh-ids">{scope.warehouses.map((w) => w.id).join(',')}</span>
          <span data-testid="sel-wh">{scope.selectedWarehouseId ?? 'none'}</span>
          <button type="button" onClick={() => scope.setSelectedWarehouseId('wh-foreign')}>
            Select Foreign WH
          </button>
          <button type="button" onClick={() => scope.setSelectedWarehouseId('wh-cross-branch')}>
            Select Cross-Branch WH
          </button>
        </div>
      );
    }

    const user = userEvent.setup();
    render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'jwt-atc',
          user: {
            id: 'u-1',
            fullName: 'Owner',
            email: 'owner@atc.com',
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
            permissions: [PERMISSIONS.BRANCH_VIEW, PERMISSIONS.WAREHOUSE_VIEW],
            companyWideLocationAccess: true,
            allowedBranchIds: [],
            allowedWarehouseIds: [],
          },
          memberships: [],
          permissions: [PERMISSIONS.BRANCH_VIEW, PERMISSIONS.WAREHOUSE_VIEW],
          requiresCompanySelection: false,
        }}
      >
        <BoundaryProbe />
      </AppProviders>
    );

    await waitFor(() => {
      expect(screen.getByTestId('wh-ids')).toHaveTextContent('wh-addis-1,wh-addis-2,wh-adama-1');
    });
    expect(screen.getByTestId('branch-ids')).not.toHaveTextContent('br-foreign');
    expect(screen.getByTestId('wh-ids')).not.toHaveTextContent('wh-foreign');
    expect(screen.getByTestId('wh-ids')).not.toHaveTextContent('wh-cross-branch');

    await user.click(screen.getByRole('button', { name: 'Select Foreign WH' }));
    await user.click(screen.getByRole('button', { name: 'Select Cross-Branch WH' }));
    expect(screen.getByTestId('sel-wh')).toHaveTextContent('none');
  });
});

