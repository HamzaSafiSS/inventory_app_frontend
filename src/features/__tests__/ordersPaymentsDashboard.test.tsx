import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../app/providers';
import { PERMISSIONS } from '../../config/permissions';
import { appRoutes } from '../../routes/router';
import { authSessionStore } from '../../services/authSessionStore';
import { catalogService } from '../../services/catalogService';
import { fulfillmentService } from '../../services/fulfillmentService';
import * as healthService from '../../services/healthService';
import { organizationService } from '../../services/organizationService';
import { returnsService } from '../../services/returnsService';
import { salesService } from '../../services/salesService';
import { createTestQueryClient } from '../../test/test-utils';

function renderWorkspaceRoute(initialEntry: string, permissions: string[]) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialEntry] });
  return render(
    <AppProviders
      queryClient={createTestQueryClient()}
      disableAutoRestore
      employeeAuthInitialState={{
        status: 'authenticated',
        accessToken: 'test-jwt',
        user: {
          id: 'emp-1',
          fullName: 'Sara Tadesse',
          email: 'sara@addistech.com',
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
}

describe('Phase 15.4 Dashboard, Sales Orders, and Payments', () => {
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
  });

  it('renders operational dashboard with Platform Foundation status and role-gated KPIs', async () => {
    vi.spyOn(salesService, 'listOrders').mockResolvedValue({
      items: [
        {
          id: 'ord-1',
          companyId: 'comp-1',
          orderNumber: 'SO-2026-009',
          orderSource: 'STAFF',
          customerId: 'cust-1',
          customerNameSnapshot: 'Awash Retail PLC',
          primaryWarehouseId: 'wh-1',
          currency: 'ETB',
          totalPayableAmount: 5500,
          paidAmount: 0,
          outstandingBalance: 5500,
          status: 'CONFIRMED',
          reservationExpiresAt: null,
          createdAt: '2026-12-16T06:30:00Z',
        },
      ],
      page: 0,
      size: 5,
      totalElements: 1,
      totalPages: 1,
    });
    vi.spyOn(fulfillmentService, 'listFulfillments').mockResolvedValue({
      items: [],
      page: 0,
      size: 5,
      totalElements: 0,
      totalPages: 1,
    });

    renderWorkspaceRoute('/', [PERMISSIONS.ORDER_VIEW, PERMISSIONS.FULFILLMENT_MANAGE]);

    expect((await screen.findAllByText('SO-2026-009')).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/platform foundation/i).length).toBeGreaterThan(0);
    expect(screen.getByText('ETB')).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(within(main).queryByText('COMPANY_OWNER')).not.toBeInTheDocument();
  });

  it('enforces atomic order confirmation rule and blocks post-dispatch cancellation on SalesOrderDetailPage', async () => {
    const user = userEvent.setup();
    vi.spyOn(salesService, 'getOrder').mockResolvedValue({
      id: 'ord-1',
      companyId: 'comp-1',
      orderNumber: 'SO-2026-010',
      orderSource: 'STAFF',
      externalSourceName: null,
      externalOrderReference: null,
      customerId: 'cust-1',
      customerNameSnapshot: 'Awash Retail PLC',
      customerAccountId: null,
      deliveryAddressId: null,
      deliveryAddressSnapshot: 'Bole Road, Addis Ababa',
      primaryWarehouseId: 'wh-1',
      currency: 'ETB',
      subtotalAmount: 2000,
      itemDiscountTotal: 0,
      orderDiscountType: null,
      orderDiscountValue: null,
      orderDiscountAmount: 0,
      shippingCharge: 0,
      taxExempt: false,
      taxLabelSnapshot: 'VAT',
      taxRatePercentSnapshot: 15,
      taxableAmount: 2000,
      taxAmount: 300,
      totalPayableAmount: 2300,
      paidAmount: 0,
      outstandingBalance: 2300,
      status: 'DISPATCHED',
      reservationId: null,
      reservationExpiresAt: null,
      reservationPolicySnapshot: null,
      createdByUserId: 'emp-1',
      submittedAt: '2026-12-16T05:00:00Z',
      confirmedByUserId: 'emp-1',
      confirmedAt: '2026-12-16T05:10:00Z',
      cancelledByUserId: null,
      cancelledAt: null,
      cancellationReason: null,
      notes: null,
      createdAt: '2026-12-16T05:00:00Z',
      items: [
        {
          id: 'soi-1',
          productVariantId: 'var-1',
          warehouseId: 'wh-1',
          skuSnapshot: 'SKU-100',
          productNameSnapshot: 'Router',
          variantNameSnapshot: 'WiFi 6',
          orderedQuantity: 2,
          dispatchedQuantity: 2,
          deliveredQuantity: 0,
          unitPrice: 1000,
          discountType: null,
          discountValue: null,
          discountAmount: 0,
          lineSubtotal: 2000,
          lineNetAmount: 2000,
          notes: null,
        },
      ],
      statusHistory: [],
    });
    vi.spyOn(salesService, 'listPayments').mockResolvedValue({
      items: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 1,
    });
    vi.spyOn(fulfillmentService, 'listFulfillments').mockResolvedValue({
      items: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 1,
    });
    vi.spyOn(returnsService, 'listReturns').mockResolvedValue({
      items: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 1,
    });

    const detailView = renderWorkspaceRoute('/orders/ord-1', [
      PERMISSIONS.ORDER_VIEW,
      PERMISSIONS.ORDER_CANCEL,
      PERMISSIONS.PAYMENT_VIEW,
    ]);

    expect((await screen.findAllByText('SO-2026-010')).length).toBeGreaterThan(0);
    // Pre-dispatch cancel must NOT be available once dispatchedQuantity > 0
    expect(screen.queryByRole('button', { name: /cancel order/i })).not.toBeInTheDocument();
    detailView.unmount();

    // Check CreateSalesOrderPage enforces 100% atomic rule notice & Suggest Warehouse Split
    vi.spyOn(salesService, 'listCustomers').mockResolvedValue({
      items: [
        {
          id: 'cust-1',
          companyId: 'comp-1',
          customerType: 'BUSINESS',
          customerName: 'Awash Retail PLC',
          email: null,
          phoneNumber: null,
          taxIdentificationNumber: null,
          status: 'ACTIVE',
          createdAt: '2026-12-01T00:00:00Z',
        },
      ],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
    });
    vi.spyOn(catalogService, 'listVariants').mockResolvedValue({
      items: [],
      page: 0,
      size: 200,
      totalElements: 0,
      totalPages: 1,
    });
    const createOrderView = renderWorkspaceRoute('/orders/new', [
      PERMISSIONS.ORDER_CREATE,
      PERMISSIONS.ORDER_CONFIRM,
      PERMISSIONS.CUSTOMER_VIEW,
    ]);
    expect(
      await createOrderView.findByText(/atomically reserves 100% of requested quantities/i)
    ).toBeInTheDocument();
    expect(
      createOrderView.getByRole('button', { name: /suggest warehouse split/i })
    ).toBeInTheDocument();
    await user.click(createOrderView.getByRole('button', { name: /add line/i }));
    expect(createOrderView.getByRole('option', { name: 'INTERNAL_STAFF' })).toBeInTheDocument();
    expect(createOrderView.getByRole('option', { name: 'CASHIER' })).toBeInTheDocument();
    expect(createOrderView.getByRole('option', { name: 'EXTERNAL_INTEGRATION' })).toBeInTheDocument();
    expect(createOrderView.queryByRole('option', { name: 'STAFF' })).not.toBeInTheDocument();
    await user.selectOptions(createOrderView.getByDisplayValue('INTERNAL_STAFF'), 'EXTERNAL_INTEGRATION');
    expect(
      await createOrderView.findByText(/external source name/i)
    ).toBeInTheDocument();
  });

  it('supports recording payments restricted strictly to CASH, BANK_TRANSFER, and MOBILE_MONEY', async () => {
    const user = userEvent.setup();
    vi.spyOn(salesService, 'listPayments').mockResolvedValue({
      items: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 1,
    });
    vi.spyOn(salesService, 'listCustomers').mockResolvedValue({
      items: [
        {
          id: 'cust-1',
          companyId: 'comp-1',
          customerType: 'BUSINESS',
          customerName: 'Awash Retail PLC',
          email: null,
          phoneNumber: null,
          taxIdentificationNumber: null,
          status: 'ACTIVE',
          createdAt: '2026-12-01T00:00:00Z',
        },
      ],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
    });

    renderWorkspaceRoute('/payments', [
      PERMISSIONS.PAYMENT_VIEW,
      PERMISSIONS.PAYMENT_RECORD,
      PERMISSIONS.CUSTOMER_VIEW,
    ]);

    await user.click(await screen.findByRole('button', { name: /record payment/i }));

    await waitFor(() => {
      expect(screen.getByLabelText('Cash')).toBeInTheDocument();
      expect(screen.getByLabelText('Bank Transfer')).toBeInTheDocument();
      expect(screen.getByLabelText('Mobile Money')).toBeInTheDocument();
    });
    expect(screen.queryByRole('radio', { name: /credit card|stripe/i })).not.toBeInTheDocument();
  });

  it('sends CustomerAddressType DELIVERY when adding a customer delivery address', async () => {
    const user = userEvent.setup();
    vi.spyOn(salesService, 'listCustomers').mockResolvedValue({
      items: [
        {
          id: 'cust-1',
          companyId: 'comp-1',
          customerType: 'BUSINESS',
          customerName: 'Awash Retail PLC',
          email: 'orders@awash.et',
          phoneNumber: '+251911000111',
          taxIdentificationNumber: null,
          status: 'ACTIVE',
          createdAt: '2026-12-01T00:00:00Z',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });
    vi.spyOn(salesService, 'getCustomerDetail').mockResolvedValue({
      id: 'cust-1',
      companyId: 'comp-1',
      customerType: 'BUSINESS',
      customerName: 'Awash Retail PLC',
      email: 'orders@awash.et',
      phoneNumber: '+251911000111',
      taxIdentificationNumber: null,
      status: 'ACTIVE',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
      contacts: [],
      addresses: [],
    });
    const addAddressSpy = vi.spyOn(salesService, 'addCustomerAddress').mockResolvedValue({
      id: 'addr-1',
      companyId: 'comp-1',
      customerId: 'cust-1',
      addressType: 'DELIVERY',
      country: 'Ethiopia',
      region: null,
      city: 'Addis Ababa',
      subCity: null,
      street: 'Bole Road',
      addressDescription: null,
      isDefault: true,
      status: 'ACTIVE',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    });

    renderWorkspaceRoute('/customers', [PERMISSIONS.CUSTOMER_VIEW, PERMISSIONS.CUSTOMER_MANAGE]);

    await user.click((await screen.findAllByRole('button', { name: /awash retail plc/i }))[0]);
    const cityInput = await screen.findByPlaceholderText(/^city/i);
    await user.clear(cityInput);
    await user.type(cityInput, 'Addis Ababa');
    await user.type(screen.getByPlaceholderText(/street/i), 'Bole Road');
    await user.click(screen.getByRole('button', { name: /add address/i }));

    await waitFor(() => {
      expect(addAddressSpy).toHaveBeenCalledWith(
        'cust-1',
        expect.objectContaining({
          addressType: 'DELIVERY',
          city: 'Addis Ababa',
        })
      );
    });
  });
});
