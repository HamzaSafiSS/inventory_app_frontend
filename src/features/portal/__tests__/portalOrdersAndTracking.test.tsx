import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { PERMISSIONS } from '../../../config/permissions';
import { appRoutes } from '../../../routes/router';
import { NormalizedApiError } from '../../../services/apiClient';
import { authSessionStore } from '../../../services/authSessionStore';
import { portalAuthService } from '../../../services/portalAuthService';
import { portalService } from '../../../services/portalService';
import { createTestQueryClient } from '../../../test/test-utils';
import type { LinkedCompanyView } from '../../../types/auth';
import type { SalesOrderDetailView, SalesOrderView } from '../../../types/sales';

const LINKED_COMPANIES: LinkedCompanyView[] = [
  {
    companyId: 'comp-1',
    companyCode: 'ATC',
    companyName: 'Addis Tech Ltd',
    customerId: 'cust-1',
    customerName: 'Selam Trading PLC',
    linkStatus: 'ACTIVE',
    linkedAt: '2026-10-01T08:00:00Z',
  },
];

const SAMPLE_ORDER_SUMMARY: SalesOrderView = {
  id: 'ord-1',
  companyId: 'comp-1',
  orderNumber: 'ORD-2026-901',
  orderSource: 'CUSTOMER_PORTAL',
  customerId: 'cust-1',
  customerNameSnapshot: 'Selam Trading PLC',
  primaryWarehouseId: 'wh-internal-99',
  currency: 'ETB',
  totalPayableAmount: 5750,
  paidAmount: 0,
  outstandingBalance: 5750,
  status: 'CONFIRMED',
  reservationExpiresAt: '2026-12-16T12:30:00Z',
  createdAt: '2026-12-16T08:00:00Z',
};

const SAMPLE_ORDER_DETAIL: SalesOrderDetailView = {
  ...SAMPLE_ORDER_SUMMARY,
  externalSourceName: null,
  externalOrderReference: null,
  customerAccountId: 'cacc-1',
  deliveryAddressId: 'addr-1',
  deliveryAddressSnapshot: 'Bole Road, Woreda 03, Addis Ababa, Ethiopia',
  subtotalAmount: 5000,
  itemDiscountTotal: 0,
  orderDiscountType: null,
  orderDiscountValue: null,
  orderDiscountAmount: 0,
  shippingCharge: 0,
  taxExempt: false,
  taxLabelSnapshot: 'VAT',
  taxRatePercentSnapshot: 15,
  taxableAmount: 5000,
  taxAmount: 750,
  reservationId: 'res-internal-secret-777',
  reservationPolicySnapshot: 'ONLINE_TIMED_EXPIRY',
  createdByUserId: 'emp-internal-secret-111',
  submittedAt: '2026-12-16T08:00:00Z',
  confirmedByUserId: 'emp-internal-secret-222',
  confirmedAt: '2026-12-16T08:01:00Z',
  cancelledByUserId: null,
  cancelledAt: null,
  cancellationReason: null,
  notes: 'Call security gate on arrival',
  items: [
    {
      id: 'soi-1',
      productVariantId: '550e8400-e29b-41d4-a716-446655440000',
      warehouseId: 'wh-internal-99',
      skuSnapshot: 'RTR-AX3000',
      productNameSnapshot: 'Enterprise Router',
      variantNameSnapshot: 'AX3000 Dual Band',
      orderedQuantity: 2,
      dispatchedQuantity: 0,
      deliveredQuantity: 0,
      unitPrice: 2500,
      discountType: null,
      discountValue: null,
      discountAmount: 0,
      lineSubtotal: 5000,
      lineNetAmount: 5000,
      notes: 'Include power adapters',
    },
  ],
  statusHistory: [
    {
      id: 'hist-1',
      fromStatus: null,
      toStatus: 'DRAFT',
      reason: 'Customer portal order created',
      actorUserId: 'emp-internal-secret-111',
      actorType: 'CUSTOMER_PORTAL',
      occurredAt: '2026-12-16T08:00:00Z',
    },
    {
      id: 'hist-2',
      fromStatus: 'DRAFT',
      toStatus: 'CONFIRMED',
      reason: 'Confirmed via customer portal',
      actorUserId: 'emp-internal-secret-222',
      actorType: 'CUSTOMER_PORTAL',
      occurredAt: '2026-12-16T08:01:00Z',
    },
  ],
};

function renderPortalRoute(
  initialEntry: string,
  options: {
    linkedCompanies?: LinkedCompanyView[];
    portalAuthenticated?: boolean;
    employeeAuthenticated?: boolean;
  } = {}
) {
  const portalAuthenticated = options.portalAuthenticated ?? true;
  const companies = options.linkedCompanies ?? LINKED_COMPANIES;
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialEntry] });

  return render(
    <AppProviders
      queryClient={createTestQueryClient()}
      disableAutoRestore
      employeeAuthInitialState={
        options.employeeAuthenticated
          ? {
              status: 'authenticated',
              accessToken: 'emp-jwt',
              user: {
                id: 'emp-1',
                fullName: 'Internal Staff',
                email: 'staff@addistech.com',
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
                permissions: [PERMISSIONS.ORDER_VIEW, PERMISSIONS.COMPANY_VIEW],
                companyWideLocationAccess: true,
                allowedBranchIds: [],
                allowedWarehouseIds: [],
              },
              memberships: [],
              permissions: [PERMISSIONS.ORDER_VIEW, PERMISSIONS.COMPANY_VIEW],
              requiresCompanySelection: false,
            }
          : { status: 'unauthenticated', accessToken: null }
      }
      portalAuthInitialState={
        portalAuthenticated
          ? {
              status: 'authenticated',
              accessToken: 'portal-jwt',
              account: {
                id: 'cacc-1',
                fullName: 'Selamawit Tadesse',
                email: 'selam@customer.com',
                phoneNumber: '+251911000111',
                accountStatus: 'ACTIVE',
                emailVerified: true,
              },
              linkedCompanies: companies,
              selectedCompanyId: companies[0]?.companyId ?? null,
            }
          : { status: 'unauthenticated', accessToken: null }
      }
    >
      <RouterProvider router={router} />
    </AppProviders>
  );
}

describe('Phase 15.5 Customer Portal Dashboard, Orders, Entry, and Tracking', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    authSessionStore.resetAllForTest();
    vi.spyOn(portalService, 'listPortalNotifications').mockResolvedValue({
      items: [],
      page: 0,
      size: 5,
      totalElements: 0,
      totalPages: 1,
    });
  });

  it('enforces strict portal vs employee route isolation', () => {
    const { unmount } = renderPortalRoute('/portal/orders', {
      portalAuthenticated: false,
      employeeAuthenticated: true,
    });
    expect(screen.getByRole('heading', { name: /customer portal sign in/i })).toBeInTheDocument();
    unmount();

    renderPortalRoute('/orders', {
      portalAuthenticated: true,
      employeeAuthenticated: false,
    });
    expect(screen.getByRole('heading', { name: /sign in to workspace/i })).toBeInTheDocument();
  });

  it('renders customer dashboard with seller context, KPIs, recent orders, and notifications without internal metrics', async () => {
    vi.spyOn(portalService, 'listPortalOrders').mockResolvedValue({
      items: [SAMPLE_ORDER_SUMMARY],
      page: 0,
      size: 6,
      totalElements: 1,
      totalPages: 1,
    });
    vi.spyOn(portalService, 'listPortalNotifications').mockResolvedValue({
      items: [
        {
          id: 'notif-1',
          notificationType: 'ORDER_CONFIRMED',
          channel: 'IN_APP',
          subject: 'Order ORD-2026-901 Confirmed',
          body: 'Your stock reservation is active.',
          status: 'DELIVERED',
          readAt: null,
          createdAt: '2026-12-16T08:02:00Z',
          relatedEntityType: 'SalesOrder',
          relatedEntityId: 'ord-1',
        },
      ],
      page: 0,
      size: 5,
      totalElements: 1,
      totalPages: 1,
    });

    renderPortalRoute('/portal');

    expect(await screen.findByText('ORD-2026-901')).toBeInTheDocument();
    expect(screen.getByText(/Addis Tech Ltd \(ATC\)/)).toBeInTheDocument();
    expect(screen.getByText('Active Orders')).toBeInTheDocument();
    expect(screen.getByText('In Fulfillment / Transit')).toBeInTheDocument();
    expect(screen.getByText('Unread Notifications')).toBeInTheDocument();
    expect(screen.getAllByText('Order ORD-2026-901 Confirmed').length).toBeGreaterThan(0);

    // Must never expose internal workspace metrics or links
    expect(screen.queryByText(/FIFO/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Background Jobs/i)).not.toBeInTheDocument();
    const hrefs = screen.getAllByRole('link').map((el) => el.getAttribute('href') ?? '');
    expect(hrefs.some((h) => h === '/' || h.startsWith('/platform') || h.includes('catalog') || h.includes('returns'))).toBe(false);
  });

  it('supports order listing filters, sorting, and responsive mobile card markup', async () => {
    const user = userEvent.setup();
    const listSpy = vi.spyOn(portalService, 'listPortalOrders').mockResolvedValue({
      items: [
        SAMPLE_ORDER_SUMMARY,
        {
          ...SAMPLE_ORDER_SUMMARY,
          id: 'ord-2',
          orderNumber: 'ORD-2026-902',
          status: 'DELIVERED',
          outstandingBalance: 0,
          paidAmount: 5750,
          reservationExpiresAt: null,
        },
      ],
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
    });

    renderPortalRoute('/portal/orders');

    expect((await screen.findAllByText('ORD-2026-901')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('ORD-2026-902').length).toBeGreaterThan(0);

    // Status filter (client-side on current page)
    await user.selectOptions(screen.getByLabelText(/filter by order status/i), 'DELIVERED');
    expect(screen.queryByText('ORD-2026-901')).not.toBeInTheDocument();
    expect(screen.getAllByText('ORD-2026-902').length).toBeGreaterThan(0);

    // Sort change passes allowed backend sort param
    await user.selectOptions(screen.getByLabelText(/sort orders/i), 'orderNumber,asc');
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith({ page: 0, size: 20, sort: 'orderNumber,asc' });
    });
  });

  it('displays order detail with customer-safe pricing, hides internal IDs, and enforces pre-dispatch cancellation', async () => {
    const user = userEvent.setup();
    vi.spyOn(portalService, 'getPortalOrder').mockResolvedValue(SAMPLE_ORDER_DETAIL);
    const cancelSpy = vi.spyOn(portalService, 'cancelPortalOrder').mockResolvedValue({
      ...SAMPLE_ORDER_DETAIL,
      status: 'CANCELLED',
      cancellationReason: 'Ordered wrong quantity',
    });

    const { unmount } = renderPortalRoute('/portal/orders/ord-1');

    expect(await screen.findByRole('heading', { name: /Order ORD-2026-901/i })).toBeInTheDocument();
    expect(screen.getAllByText(/RTR-AX3000/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Approved Pricing Breakdown/i)).toBeInTheDocument();
    expect(screen.getByText(/Itemized payment transaction receipts are not available/i)).toBeInTheDocument();

    // Internal IDs / warehouse IDs / actors must NEVER appear in the DOM
    expect(screen.queryByText('res-internal-secret-777')).not.toBeInTheDocument();
    expect(screen.queryByText('emp-internal-secret-111')).not.toBeInTheDocument();
    expect(screen.queryByText('emp-internal-secret-222')).not.toBeInTheDocument();
    expect(screen.queryByText('wh-internal-99')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel order/i }));
    const dialog = screen.getByRole('alertdialog');
    await user.type(within(dialog).getByLabelText(/cancellation reason/i), 'Ordered wrong quantity');
    await user.click(within(dialog).getByRole('button', { name: /cancel order/i }));

    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledWith('ord-1', 'Ordered wrong quantity');
    });
    unmount();

    // Post-dispatch order must NOT show Cancel Order button
    vi.spyOn(portalService, 'getPortalOrder').mockResolvedValue({
      ...SAMPLE_ORDER_DETAIL,
      status: 'DISPATCHED',
    });
    renderPortalRoute('/portal/orders/ord-1');
    expect(await screen.findByRole('heading', { name: /Order ORD-2026-901/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel order/i })).not.toBeInTheDocument();
    expect(screen.getByText(/cannot be cancelled online/i)).toBeInTheDocument();
  });

  it('validates SKU/variant UUID order entry, loads customer addresses, submits CreatePortalOrderCommand, and surfaces backend errors', async () => {
    const user = userEvent.setup();
    vi.spyOn(portalAuthService, 'listLinkedCustomerAddresses').mockResolvedValue([
      {
        id: 'addr-1',
        companyId: 'comp-1',
        customerId: 'cust-1',
        addressType: 'SHIPPING',
        country: 'Ethiopia',
        region: 'Addis Ababa',
        city: 'Addis Ababa',
        subCity: 'Bole',
        street: 'Cameroon St',
        addressDescription: 'Near Atlas',
        isDefault: true,
        status: 'ACTIVE',
      },
    ]);
    const createSpy = vi
      .spyOn(portalService, 'createPortalOrder')
      .mockRejectedValueOnce(
        new NormalizedApiError({
          code: 'INSUFFICIENT_AVAILABLE_STOCK',
          message: 'Insufficient available stock for SKU RTR-AX3000',
          status: 422,
        })
      )
      .mockResolvedValueOnce({
        ...SAMPLE_ORDER_DETAIL,
        id: 'ord-new-1',
        orderNumber: 'PRT-20261216-TEST',
      });
    vi.spyOn(portalService, 'getPortalOrder').mockResolvedValue({
      ...SAMPLE_ORDER_DETAIL,
      id: 'ord-new-1',
      orderNumber: 'PRT-20261216-TEST',
    });

    renderPortalRoute('/portal/orders/new');

    expect(await screen.findByText(/SKU \/ Variant Entry \(v1\)/i)).toBeInTheDocument();
    expect((await screen.findAllByText(/Cameroon St, Bole, Addis Ababa/i)).length).toBeGreaterThan(0);

    // Invalid UUID triggers client validation before calling backend
    const variantInput = screen.getByLabelText(/product variant id/i);
    await user.type(variantInput, 'not-a-uuid');
    const submitButtons = screen.getAllByRole('button', { name: /place & confirm/i });
    await user.click(submitButtons[0]);

    expect(await screen.findByText(/Enter a valid Product Variant UUID/i)).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();

    // Fix UUID and quantity -> backend 422 error displayed cleanly
    await user.clear(variantInput);
    await user.type(variantInput, '550e8400-e29b-41d4-a716-446655440000');
    const qtyInput = screen.getByLabelText(/^quantity/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '3');

    const orderNumInput = screen.getByLabelText(/order number/i);
    await user.clear(orderNumInput);
    await user.type(orderNumInput, 'PRT-20261216-TEST');

    await user.click(screen.getAllByRole('button', { name: /place & confirm/i })[0]);
    expect(
      await screen.findByText(/Insufficient available stock for SKU RTR-AX3000/i)
    ).toBeInTheDocument();

    // Retry -> succeeds and navigates to order detail
    await user.click(screen.getAllByRole('button', { name: /place & confirm/i })[0]);
    await waitFor(() => {
      expect(createSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          orderNumber: 'PRT-20261216-TEST',
          customerId: 'cust-1',
          deliveryAddressId: 'addr-1',
          confirmImmediately: true,
          items: [
            expect.objectContaining({
              productVariantId: '550e8400-e29b-41d4-a716-446655440000',
              quantity: 3,
            }),
          ],
        })
      );
    });
    expect(await screen.findByRole('heading', { name: /Order PRT-20261216-TEST/i })).toBeInTheDocument();
  });

  it('renders customer-safe tracking timeline, omits null scheduledAt, shows POD & attempts, and handles empty or 403 states', async () => {
    vi.spyOn(portalService, 'getPortalOrderTracking').mockResolvedValueOnce({
      orderId: 'ord-1',
      orderNumber: 'ORD-2026-901',
      orderStatus: 'DELIVERED',
      deliveryAddressSnapshot: 'Bole Road, Addis Ababa',
      createdAt: '2026-12-16T08:00:00Z',
      confirmedAt: '2026-12-16T08:05:00Z',
      shipments: [
        {
          deliveryId: 'del-1',
          deliveryNumber: 'DEL-2026-011',
          trackingNumber: 'TRK-88219',
          deliveryStatus: 'DELIVERED',
          deliveryAddressSnapshot: 'Bole Road, Addis Ababa',
          scheduledAt: null,
          startedAt: '2026-12-16T09:00:00Z',
          deliveredAt: '2026-12-16T11:30:00Z',
          proofOfDelivery: {
            receivedByName: 'Dawit Bekele',
            confirmedAt: '2026-12-16T11:30:00Z',
          },
          attempts: [
            {
              attemptNumber: 1,
              outcome: 'DELIVERED',
              attemptedAt: '2026-12-16T11:30:00Z',
              nextAttemptAt: null,
            },
          ],
        },
      ],
    });

    const { unmount } = renderPortalRoute('/portal/orders/ord-1/tracking');

    expect(await screen.findByText('DEL-2026-011')).toBeInTheDocument();
    expect(screen.getByText('TRK-88219')).toBeInTheDocument();
    expect(screen.getByText(/Proof of Delivery Confirmed/i)).toBeInTheDocument();
    expect(screen.getByText('Dawit Bekele')).toBeInTheDocument();
    expect(screen.getByText('Attempt #1')).toBeInTheDocument();
    // scheduledAt was null -> label must not be invented
    expect(screen.queryByText(/Scheduled Delivery/i)).not.toBeInTheDocument();
    unmount();

    // Empty tracking state
    vi.spyOn(portalService, 'getPortalOrderTracking').mockResolvedValueOnce({
      orderId: 'ord-1',
      orderNumber: 'ORD-2026-901',
      orderStatus: 'CONFIRMED',
      deliveryAddressSnapshot: null,
      createdAt: '2026-12-16T08:00:00Z',
      confirmedAt: '2026-12-16T08:05:00Z',
      shipments: [],
    });
    const { unmount: unmountEmpty } = renderPortalRoute('/portal/orders/ord-1/tracking');
    expect(await screen.findByText(/No shipment tracking available yet/i)).toBeInTheDocument();
    unmountEmpty();

    // Ownership boundary 403 forbidden state
    vi.spyOn(portalService, 'getPortalOrderTracking').mockRejectedValueOnce(
      new NormalizedApiError({
        code: 'FORBIDDEN',
        message: 'Customer portal account cannot access this order',
        status: 403,
      })
    );
    renderPortalRoute('/portal/orders/other-customer-order/tracking');
    expect(await screen.findByRole('alert')).toHaveTextContent(/Tracking Access Restricted/i);
  });

  it('suppresses internal employee notes and history reasons on staff-originated orders and handles confirm 409 conflict', async () => {
    const user = userEvent.setup();
    const staffOrder: SalesOrderDetailView = {
      ...SAMPLE_ORDER_DETAIL,
      id: 'ord-staff-1',
      orderNumber: 'SO-STAFF-401',
      orderSource: 'STAFF',
      status: 'DRAFT',
      notes: 'SECRET_INTERNAL_MARGIN_NOTE',
      cancellationReason: 'SECRET_STAFF_CANCEL_NOTE',
      items: [
        {
          ...SAMPLE_ORDER_DETAIL.items[0],
          notes: 'SECRET_WAREHOUSE_PICK_NOTE',
        },
      ],
      statusHistory: [
        {
          id: 'h-staff-1',
          fromStatus: null,
          toStatus: 'DRAFT',
          reason: 'SECRET_EMPLOYEE_REMARK',
          actorUserId: 'emp-999',
          actorType: 'INTERNAL_USER',
          occurredAt: '2026-12-16T08:00:00Z',
        },
      ],
    };

    vi.spyOn(portalService, 'getPortalOrder').mockResolvedValue(staffOrder);
    const confirmSpy = vi
      .spyOn(portalService, 'confirmPortalOrder')
      .mockRejectedValueOnce(
        new NormalizedApiError({
          code: 'ORDER_ALREADY_CONFIRMED',
          message: 'Order SO-STAFF-401 is already confirmed',
          status: 409,
          correlationId: 'corr-409-test',
        })
      );

    renderPortalRoute('/portal/orders/ord-staff-1');

    expect(await screen.findByRole('heading', { name: /Order SO-STAFF-401/i })).toBeInTheDocument();
    expect(screen.queryByText('SECRET_INTERNAL_MARGIN_NOTE')).not.toBeInTheDocument();
    expect(screen.queryByText('SECRET_WAREHOUSE_PICK_NOTE')).not.toBeInTheDocument();
    expect(screen.queryByText('SECRET_EMPLOYEE_REMARK')).not.toBeInTheDocument();
    expect(screen.queryByText('SECRET_STAFF_CANCEL_NOTE')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reorder items/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm order/i }));
    await waitFor(() => {
      expect(confirmSpy).toHaveBeenCalledWith('ord-staff-1');
    });
    const alerts = await screen.findAllByRole('alert');
    const persistentAlert = alerts.find((el) => el.textContent?.includes('corr-409-test'));
    expect(persistentAlert).toBeDefined();
    expect(persistentAlert).toHaveTextContent(/Could not confirm order/i);
    expect(persistentAlert).toHaveTextContent(/already confirmed/i);
  });

  it('prefills Option B SKU/variant lines via ?reorderFrom, validates empty quantity, and discloses multi-company list scope', async () => {
    const user = userEvent.setup();
    const multiCompanies: LinkedCompanyView[] = [
      ...LINKED_COMPANIES,
      {
        companyId: 'comp-2',
        companyCode: 'NILE',
        companyName: 'Nile Supply Co',
        customerId: 'cust-2',
        customerName: 'Selam Retail',
        linkStatus: 'ACTIVE',
        linkedAt: '2026-11-01T08:00:00Z',
      },
    ];

    vi.spyOn(portalService, 'listPortalOrders').mockResolvedValue({
      items: [SAMPLE_ORDER_SUMMARY],
      page: 0,
      size: 6,
      totalElements: 1,
      totalPages: 1,
    });

    const { unmount } = renderPortalRoute('/portal', { linkedCompanies: multiCompanies });
    expect(await screen.findByText(/aggregate all active linked sellers/i)).toBeInTheDocument();
    unmount();

    vi.spyOn(portalService, 'getPortalOrder').mockResolvedValue(SAMPLE_ORDER_DETAIL);
    vi.spyOn(portalAuthService, 'listLinkedCustomerAddresses').mockResolvedValue([]);
    const createSpy = vi.spyOn(portalService, 'createPortalOrder');

    renderPortalRoute('/portal/orders/new?reorderFrom=ord-1', { linkedCompanies: multiCompanies });

    expect(
      await screen.findByText(/Verified from previous order: RTR-AX3000 — Enterprise Router/i)
    ).toBeInTheDocument();
    const qtyInput = screen.getByLabelText(/^quantity/i);
    expect(qtyInput).toHaveValue(2);

    // Clearing quantity triggers explicit client validation
    await user.clear(qtyInput);
    await user.click(screen.getAllByRole('button', { name: /place & confirm/i })[0]);
    expect(await screen.findByText(/Quantity is required/i)).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('displays multi-seller orders with seller filter and refreshes portal queries on seller context switch', async () => {
    const user = userEvent.setup();
    const multiCompanies: LinkedCompanyView[] = [
      ...LINKED_COMPANIES,
      {
        companyId: 'comp-2',
        companyCode: 'NILE',
        companyName: 'Nile Supply Co',
        customerId: 'cust-2',
        customerName: 'Selam Retail',
        linkStatus: 'ACTIVE',
        linkedAt: '2026-11-01T08:00:00Z',
      },
    ];

    const secondaryOrder: SalesOrderView = {
      ...SAMPLE_ORDER_SUMMARY,
      id: 'ord-comp2',
      companyId: 'comp-2',
      orderNumber: 'ORD-NILE-202',
      customerId: 'cust-2',
      customerNameSnapshot: 'Selam Retail',
    };

    const listOrdersSpy = vi.spyOn(portalService, 'listPortalOrders').mockResolvedValue({
      items: [SAMPLE_ORDER_SUMMARY, secondaryOrder],
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
    });

    const { unmount } = renderPortalRoute('/portal/orders', { linkedCompanies: multiCompanies });

    expect((await screen.findAllByText('ORD-2026-901')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('ORD-NILE-202').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Addis Tech Ltd').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Nile Supply Co').length).toBeGreaterThan(0);

    await user.selectOptions(screen.getByLabelText(/filter by seller company/i), 'comp-2');
    expect(screen.queryByText('ORD-2026-901')).not.toBeInTheDocument();
    expect(screen.getAllByText('ORD-NILE-202').length).toBeGreaterThan(0);
    unmount();

    const callsBeforeSwitch = listOrdersSpy.mock.calls.length;
    renderPortalRoute('/portal', { linkedCompanies: multiCompanies });
    await waitFor(() => {
      expect(listOrdersSpy.mock.calls.length).toBeGreaterThan(callsBeforeSwitch);
    });
    const callsAfterMount = listOrdersSpy.mock.calls.length;
    await user.selectOptions(screen.getByLabelText(/active linked seller company/i), 'comp-2');
    await waitFor(() => {
      expect(listOrdersSpy.mock.calls.length).toBeGreaterThan(callsAfterMount);
    });
  });
});

