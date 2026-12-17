import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../app/providers';
import { EmptyState } from '../../components/feedback/EmptyState';
import { ErrorState } from '../../components/feedback/ErrorState';
import { PERMISSIONS } from '../../config/permissions';
import { appRoutes } from '../../routes/router';
import { authSessionStore } from '../../services/authSessionStore';
import * as healthService from '../../services/healthService';
import { notificationService } from '../../services/notificationService';
import { organizationService } from '../../services/organizationService';
import { returnsService } from '../../services/returnsService';
import { createTestQueryClient } from '../../test/test-utils';

function renderWorkspaceRoute(initialEntry: string, permissions: string[]) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialEntry] });
  const view = render(
    <AppProviders
      queryClient={createTestQueryClient()}
      disableAutoRestore
      employeeAuthInitialState={{
        status: 'authenticated',
        accessToken: 'test-jwt',
        user: {
          id: 'emp-1',
          fullName: 'Dawit Mekonnen',
          email: 'dawit@addistech.com',
          phoneNumber: null,
          actorType: 'INTERNAL_USER',
          accountStatus: 'ACTIVE',
          emailVerified: true,
        },
        activeCompany: {
          companyId: 'comp-1',
          companyCode: 'ATC',
          companyName: 'Addis Tech Trading',
          membershipId: 'mem-1',
          roles: ['COMPANY_OWNER'],
          permissions,
          companyWideLocationAccess: true,
          allowedBranchIds: [],
          allowedWarehouseIds: [],
        },
      }}
    >
      <RouterProvider router={router} />
    </AppProviders>
  );
  return { ...view, router };
}

describe('Phase 15.7 UI Polish, Accessibility, and Regression Checks', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    authSessionStore.resetAllForTest();
    vi.spyOn(organizationService, 'getHierarchy').mockResolvedValue([
      {
        branch: {
          id: 'br-1',
          companyId: 'comp-1',
          branchCode: 'MAIN',
          branchName: 'Main Branch',
          address: null,
          phoneNumber: null,
          status: 'ACTIVE',
          createdAt: '2026-01-01T00:00:00Z',
        },
        warehouses: [
          {
            id: 'wh-1',
            companyId: 'comp-1',
            branchId: 'br-1',
            warehouseCode: 'WH-01',
            warehouseName: 'Central Warehouse',
            address: null,
            status: 'ACTIVE',
            createdAt: '2026-01-01T00:00:00Z',
          },
        ],
      },
    ]);
    vi.spyOn(healthService, 'fetchSystemHealth').mockResolvedValue({
      success: true,
      message: 'OK',
      timestamp: '2026-12-16T07:00:00Z',
      errors: null,
      data: {
        application: 'Enterprise Inventory',
        status: 'UP',
        databaseStatus: 'UP',
        defaultCurrency: 'ETB',
        checkedAt: '2026-12-16T07:00:00Z',
      },
    });
    vi.spyOn(notificationService, 'listMyNotifications').mockResolvedValue({
      items: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 1,
    });
  });

  it('supports semantic h1 headings on standalone ErrorState and EmptyState views', () => {
    const { rerender } = render(<ErrorState kind="not-found" headingAs="h1" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Resource Not Found' })).toBeInTheDocument();

    rerender(<EmptyState title="No Active Companies" headingAs="h1" />);
    expect(screen.getByRole('heading', { level: 1, name: 'No Active Companies' })).toBeInTheDocument();
  });

  it('avoids double workspace container nesting and renders responsive mobile card markup on ReturnsPage', async () => {
    vi.spyOn(returnsService, 'getReturn').mockResolvedValue({
      returnRequest: {
        id: 'ret-1',
        companyId: 'comp-1',
        returnNumber: 'RET-2026-01',
        salesOrderId: 'ord-1',
        orderNumberSnapshot: 'SO-2026-01',
        customerId: 'cust-1',
        customerNameSnapshot: 'Awash Retail PLC',
        returnReason: 'Damaged outer carton',
        returnStatus: 'APPROVED',
        currency: 'ETB',
        requestedAt: '2026-12-16T06:00:00Z',
        requestedBy: 'emp-1',
        approvedByUserId: 'emp-1',
        approvedAt: '2026-12-16T06:30:00Z',
        rejectedByUserId: null,
        rejectedAt: null,
        rejectionReason: null,
        completedAt: null,
        notes: null,
        createdAt: '2026-12-16T06:00:00Z',
        updatedAt: '2026-12-16T06:30:00Z',
      },
      items: [
        {
          id: 'ri-1',
          salesOrderItemId: 'soi-1',
          productVariantId: 'var-1',
          receivingWarehouseId: 'wh-1',
          skuSnapshot: 'SKU-RET-MOBILE-1',
          productNameSnapshot: 'Router',
          variantNameSnapshot: 'WiFi 6',
          requestedQuantity: 4,
          approvedQuantity: 4,
          receivedQuantity: 4,
          restockedQuantity: 2,
          damagedQuantity: 2,
          quarantinedQuantity: 0,
          rejectedQuantity: 0,
          returnCondition: 'MIXED',
          originalUnitCost: 30,
          originalCostLayerId: null,
          currency: 'ETB',
          inspections: [],
        },
      ],
    });
    vi.spyOn(returnsService, 'listRefunds').mockResolvedValue({
      items: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 1,
    });

    const { container } = renderWorkspaceRoute('/returns/ret-1', [PERMISSIONS.REFUND_VIEW]);

    expect(await screen.findByText('Returned Lines')).toBeInTheDocument();
    expect(screen.getAllByText('SKU-RET-MOBILE-1').length).toBeGreaterThanOrEqual(2);

    const workspaceWrappers = container.querySelectorAll('.max-w-\\[var\\(--layout-max-workspace\\)\\]');
    expect(workspaceWrappers).toHaveLength(1);
  });

  it('keeps NotificationsPage active tab synchronized with route changes', async () => {
    const user = userEvent.setup();
    vi.spyOn(notificationService, 'getPreferences').mockResolvedValue({
      preferences: [
        {
          notificationType: 'STOCKOUT_ALERT',
          channel: 'IN_APP',
          enabled: true,
          mandatory: true,
        },
      ],
    });

    const { router } = renderWorkspaceRoute('/notifications', [PERMISSIONS.NOTIFICATION_VIEW]);

    const inboxTab = await screen.findByRole('tab', { name: /inbox \(0\)/i }, { timeout: 4000 });
    const prefsTab = screen.getByRole('tab', { name: /preferences/i });
    expect(inboxTab).toHaveAttribute('aria-selected', 'true');
    expect(prefsTab).toHaveAttribute('aria-selected', 'false');

    await user.click(prefsTab);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/notifications/preferences');
      expect(screen.getByRole('tab', { name: /preferences/i })).toHaveAttribute('aria-selected', 'true');
    });

    await act(async () => {
      await router.navigate('/notifications');
    });
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /inbox \(0\)/i })).toHaveAttribute('aria-selected', 'true');
    });
  });
});
