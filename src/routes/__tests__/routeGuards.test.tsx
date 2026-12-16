import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../app/providers';
import { buildEmployeeNavigation, buildPlatformNavigation } from '../../config/navigation';
import { PERMISSIONS } from '../../config/permissions';
import { appRoutes } from '../router';
import { authSessionStore } from '../../services/authSessionStore';
import * as healthService from '../../services/healthService';
import { organizationService } from '../../services/organizationService';
import { createTestQueryClient } from '../../test/test-utils';

function renderGuardedRoute(
  initialEntry: string,
  options: {
    employeeAuth?: Parameters<typeof AppProviders>[0]['employeeAuthInitialState'];
    portalAuth?: Parameters<typeof AppProviders>[0]['portalAuthInitialState'];
  } = {}
) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialEntry] });
  return render(
    <AppProviders
      queryClient={createTestQueryClient()}
      disableAutoRestore
      employeeAuthInitialState={
        options.employeeAuth ?? { status: 'unauthenticated', accessToken: null }
      }
      portalAuthInitialState={
        options.portalAuth ?? { status: 'unauthenticated', accessToken: null }
      }
    >
      <RouterProvider router={router} />
    </AppProviders>
  );
}

describe('Phase 15.3 Permission-Based Navigation & Protected Route Boundaries', () => {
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

  it('redirects unauthenticated users to their respective auth entry without crossing contexts', () => {
    const { unmount } = renderGuardedRoute('/');
    expect(screen.getByRole('heading', { name: /sign in to workspace/i })).toBeInTheDocument();
    unmount();

    const { unmount: unmountPlatform } = renderGuardedRoute('/platform/companies');
    expect(screen.getByRole('heading', { name: /sign in to workspace/i })).toBeInTheDocument();
    unmountPlatform();

    renderGuardedRoute('/portal/orders');
    expect(screen.getByRole('heading', { name: /customer portal sign in/i })).toBeInTheDocument();
  });

  it('enforces deny-by-default navigation when permissions are empty or unavailable', () => {
    expect(buildEmployeeNavigation([], 'INTERNAL_USER')).toEqual([]);
    expect(buildPlatformNavigation([], 'SUPER_ADMIN')).toEqual([]);
    expect(buildEmployeeNavigation([PERMISSIONS.COMPANY_VIEW], 'SUPER_ADMIN')).toEqual([]);
    expect(buildPlatformNavigation([PERMISSIONS.PLATFORM_COMPANY_VIEW], 'INTERNAL_USER')).toEqual([]);
  });

  it('hides FIFO Costing and Purchase Orders from WAREHOUSE_STAFF and blocks direct URL access with 403', () => {
    const warehousePerms = [
      PERMISSIONS.WAREHOUSE_VIEW,
      PERMISSIONS.PRODUCT_VIEW,
      PERMISSIONS.GOODS_RECEIPT_CREATE,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.FULFILLMENT_MANAGE,
    ];

    const nav = buildEmployeeNavigation(warehousePerms, 'INTERNAL_USER');
    const labels = nav.flatMap((g) => g.items.map((i) => i.label));
    expect(labels).toContain('Stock Balances');
    expect(labels).toContain('Goods Receipts');
    expect(labels).not.toContain('FIFO Costing');
    expect(labels).not.toContain('Purchase Orders');

    renderGuardedRoute('/costing', {
      employeeAuth: {
        status: 'authenticated',
        accessToken: 'jwt-wh',
        user: {
          id: 'u-wh',
          fullName: 'WH Staff',
          email: 'wh@atc.com',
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
          roles: ['WAREHOUSE_STAFF'],
          permissions: warehousePerms,
          companyWideLocationAccess: false,
          allowedBranchIds: [],
          allowedWarehouseIds: ['wh-1'],
        },
        memberships: [
          {
            membershipId: 'mem-1',
            companyId: 'comp-1',
            companyCode: 'ATC',
            companyName: 'Addis Tech Ltd',
            membershipStatus: 'ACTIVE',
            companyStatus: 'ACTIVE',
            joinedAt: '2026-01-01T00:00:00Z',
            roles: ['WAREHOUSE_STAFF'],
          },
        ],
        permissions: warehousePerms,
        requiresCompanySelection: false,
      },
    });

    expect(screen.getByRole('alert')).toHaveTextContent(/access restricted/i);
  });

  it('blocks internal company users from /platform/* with 403 and keeps SUPER_ADMIN isolated in /platform', () => {
    const { unmount } = renderGuardedRoute('/platform', {
      employeeAuth: {
        status: 'authenticated',
        accessToken: 'jwt-owner',
        user: {
          id: 'u-owner',
          fullName: 'Company Owner',
          email: 'owner@atc.com',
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
        permissions: [PERMISSIONS.COMPANY_VIEW],
        requiresCompanySelection: false,
      },
    });

    expect(screen.getByRole('alert')).toHaveTextContent(/platform administration restricted/i);
    unmount();

    // SUPER_ADMIN navigating to / redirects into /platform
    renderGuardedRoute('/', {
      employeeAuth: {
        status: 'authenticated',
        accessToken: 'jwt-sa',
        user: {
          id: 'u-sa',
          fullName: 'Super Admin',
          email: 'sa@platform.com',
          phoneNumber: null,
          actorType: 'SUPER_ADMIN',
          accountStatus: 'ACTIVE',
          emailVerified: true,
        },
        activeCompany: null,
        memberships: [],
        permissions: [PERMISSIONS.PLATFORM_COMPANY_VIEW],
        requiresCompanySelection: false,
      },
    });

    expect(screen.getByRole('heading', { name: /platform administration/i })).toBeInTheDocument();
  });

  it('requires actual PLATFORM_* permissions for /platform and matches PLATFORM_CONFIG_MANAGE on /platform/permissions', () => {
    // SUPER_ADMIN with zero permissions must be denied even on /platform index
    const { unmount } = renderGuardedRoute('/platform', {
      employeeAuth: {
        status: 'authenticated',
        accessToken: 'jwt-sa-empty',
        user: {
          id: 'u-sa-0',
          fullName: 'Unprivileged Admin',
          email: 'sa0@platform.com',
          phoneNumber: null,
          actorType: 'SUPER_ADMIN',
          accountStatus: 'ACTIVE',
          emailVerified: true,
        },
        activeCompany: null,
        memberships: [],
        permissions: [],
        requiresCompanySelection: false,
      },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/platform permission required/i);
    unmount();

    // SUPER_ADMIN with only PLATFORM_COMPANY_VIEW cannot access /platform/permissions (requires PLATFORM_CONFIG_MANAGE)
    const { unmount: unmountPerms } = renderGuardedRoute('/platform/permissions', {
      employeeAuth: {
        status: 'authenticated',
        accessToken: 'jwt-sa-view',
        user: {
          id: 'u-sa-1',
          fullName: 'Company Viewer SA',
          email: 'saview@platform.com',
          phoneNumber: null,
          actorType: 'SUPER_ADMIN',
          accountStatus: 'ACTIVE',
          emailVerified: true,
        },
        activeCompany: null,
        memberships: [],
        permissions: [PERMISSIONS.PLATFORM_COMPANY_VIEW],
        requiresCompanySelection: false,
      },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/platform permission required/i);
    unmountPerms();

    // Direct URL access to /platform/permissions succeeds when PLATFORM_CONFIG_MANAGE is granted
    renderGuardedRoute('/platform/permissions', {
      employeeAuth: {
        status: 'authenticated',
        accessToken: 'jwt-sa-cfg',
        user: {
          id: 'u-sa-2',
          fullName: 'Config SA',
          email: 'sacfg@platform.com',
          phoneNumber: null,
          actorType: 'SUPER_ADMIN',
          accountStatus: 'ACTIVE',
          emailVerified: true,
        },
        activeCompany: null,
        memberships: [],
        permissions: [PERMISSIONS.PLATFORM_CONFIG_MANAGE],
        requiresCompanySelection: false,
      },
    });
    expect(screen.getByRole('heading', { name: /platform permissions/i })).toBeInTheDocument();
  });

  it('prevents portal account and employee contexts from crossing route namespaces on direct navigation', () => {
    // Employee authenticated + Portal unauthenticated navigating directly to /portal/orders -> Portal login
    const { unmount } = renderGuardedRoute('/portal/orders', {
      employeeAuth: {
        status: 'authenticated',
        accessToken: 'jwt-emp',
        user: {
          id: 'u-emp',
          fullName: 'Employee User',
          email: 'emp@atc.com',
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
      portalAuth: { status: 'unauthenticated', accessToken: null },
    });
    expect(screen.getByRole('heading', { name: /customer portal sign in/i })).toBeInTheDocument();
    unmount();

    // Portal authenticated + Employee unauthenticated navigating directly to / or /platform -> Employee login
    renderGuardedRoute('/platform/companies', {
      employeeAuth: { status: 'unauthenticated', accessToken: null },
      portalAuth: {
        status: 'authenticated',
        accessToken: 'jwt-portal',
        account: {
          id: 'c-1',
          fullName: 'Portal Customer',
          email: 'c@example.com',
          phoneNumber: null,
          accountStatus: 'ACTIVE',
          emailVerified: true,
        },
      },
    });
    expect(screen.getByRole('heading', { name: /sign in to workspace/i })).toBeInTheDocument();
  });
});

