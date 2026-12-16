import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { appRoutes } from '../../../routes/router';
import { NormalizedApiError } from '../../../services/apiClient';
import { authSessionStore } from '../../../services/authSessionStore';
import { portalAuthService } from '../../../services/portalAuthService';
import { portalService } from '../../../services/portalService';
import { createTestQueryClient } from '../../../test/test-utils';
import type { LinkedCompanyView } from '../../../types/auth';

const MULTI_COMPANIES: LinkedCompanyView[] = [
  {
    companyId: 'comp-1',
    companyCode: 'ATC',
    companyName: 'Addis Tech Ltd',
    customerId: 'cust-1',
    customerName: 'Selam Trading PLC',
    linkStatus: 'ACTIVE',
    linkedAt: '2026-10-01T08:00:00Z',
  },
  {
    companyId: 'comp-2',
    companyCode: 'NILE',
    companyName: 'Nile Supply Co',
    customerId: 'cust-2',
    customerName: 'Selam Retail Branch',
    linkStatus: 'ACTIVE',
    linkedAt: '2026-11-01T08:00:00Z',
  },
];

function renderPortalPage(initialEntry: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialEntry] });
  return render(
    <AppProviders
      queryClient={createTestQueryClient()}
      disableAutoRestore
      portalAuthInitialState={{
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
        linkedCompanies: MULTI_COMPANIES,
        selectedCompanyId: 'comp-1',
      }}
    >
      <RouterProvider router={router} />
    </AppProviders>
  );
}

describe('Phase 15.5 Customer Profile, Addresses, Notifications, and Session Lifecycle', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    authSessionStore.resetAllForTest();
  });

  it('renders customer profile, linked company switching, and read-only saved addresses without unbacked edit controls', async () => {
    const user = userEvent.setup();
    vi.spyOn(portalService, 'listPortalNotifications').mockResolvedValue({
      items: [],
      page: 0,
      size: 5,
      totalElements: 0,
      totalPages: 1,
    });
    vi.spyOn(portalAuthService, 'getPortalProfile').mockResolvedValue({
      account: {
        id: 'cacc-1',
        fullName: 'Selamawit Tadesse',
        email: 'selam@customer.com',
        phoneNumber: '+251911000111',
        accountStatus: 'ACTIVE',
        emailVerified: true,
      },
      linkedCompanies: MULTI_COMPANIES,
    });
    const customerSpy = vi
      .spyOn(portalAuthService, 'getLinkedCustomer')
      .mockImplementation(async (custId) => ({
        customerId: custId,
        companyId: custId === 'cust-1' ? 'comp-1' : 'comp-2',
        customerType: 'BUSINESS',
        customerName: custId === 'cust-1' ? 'Selam Trading PLC' : 'Selam Retail Branch',
        email: 'orders@selamtrading.com',
        phoneNumber: '+251911223344',
        status: 'ACTIVE',
      }));
    const addressSpy = vi
      .spyOn(portalAuthService, 'listLinkedCustomerAddresses')
      .mockImplementation(async (custId) =>
        custId === 'cust-1'
          ? [
              {
                id: 'addr-1',
                companyId: 'comp-1',
                customerId: 'cust-1',
                addressType: 'SHIPPING',
                country: 'Ethiopia',
                region: 'Addis Ababa',
                city: 'Addis Ababa',
                subCity: 'Bole',
                street: 'Bole Medhanialem St',
                addressDescription: 'Gate 2',
                isDefault: true,
                status: 'ACTIVE',
              },
            ]
          : []
      );

    renderPortalPage('/portal/profile');

    expect(await screen.findByText(/read-only in v1 \(GAP-05\)/i)).toBeInTheDocument();
    expect(await screen.findByText(/Bole Medhanialem St, Bole, Addis Ababa/i)).toBeInTheDocument();
    expect(screen.getByText('DEFAULT')).toBeInTheDocument();

    // Must not fabricate unsupported edit/add address buttons
    expect(screen.queryByRole('button', { name: /add address/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit profile/i })).not.toBeInTheDocument();

    // Switch linked seller company -> fetches second customer's profile & addresses
    await user.selectOptions(screen.getByLabelText(/select linked seller company/i), 'cust-2');
    await waitFor(() => {
      expect(customerSpy).toHaveBeenCalledWith('cust-2');
      expect(addressSpy).toHaveBeenCalledWith('cust-2');
    });
    expect(await screen.findByText(/No saved delivery addresses/i)).toBeInTheDocument();
  });

  it('supports portal notifications inbox, detail drawer, mark read, mark all read, and preferences', async () => {
    const user = userEvent.setup();
    vi.spyOn(portalService, 'listPortalNotifications').mockResolvedValue({
      items: [
        {
          id: 'n-1',
          notificationType: 'DELIVERY_COMPLETED',
          channel: 'IN_APP',
          subject: 'Delivery DEL-001 Completed',
          body: 'Signed by Dawit Bekele.',
          status: 'SENT',
          readAt: null,
          createdAt: '2026-12-16T10:00:00Z',
          relatedEntityType: 'SalesOrder',
          relatedEntityId: 'ord-1',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });
    const getDetailSpy = vi.spyOn(portalService, 'getPortalNotification').mockResolvedValue({
      id: 'n-1',
      notificationType: 'DELIVERY_COMPLETED',
      channel: 'IN_APP',
      subject: 'Delivery DEL-001 Completed',
      body: 'Signed by Dawit Bekele.',
      status: 'SENT',
      readAt: null,
      createdAt: '2026-12-16T10:00:00Z',
      relatedEntityType: 'SalesOrder',
      relatedEntityId: 'ord-1',
    });
    const markReadSpy = vi.spyOn(portalService, 'markPortalNotificationRead').mockResolvedValue({
      id: 'n-1',
      notificationType: 'DELIVERY_COMPLETED',
      channel: 'IN_APP',
      subject: 'Delivery DEL-001 Completed',
      body: 'Signed by Dawit Bekele.',
      status: 'READ',
      readAt: '2026-12-16T10:05:00Z',
      createdAt: '2026-12-16T10:00:00Z',
      relatedEntityType: 'SalesOrder',
      relatedEntityId: 'ord-1',
    });
    const markAllSpy = vi.spyOn(portalService, 'markAllPortalNotificationsRead').mockResolvedValue(1);
    vi.spyOn(portalService, 'getPortalNotificationPreferences').mockResolvedValue({
      preferences: [
        {
          notificationType: 'ORDER_CONFIRMED',
          channel: 'EMAIL',
          enabled: true,
          mandatory: true,
        },
        {
          notificationType: 'DELIVERY_COMPLETED',
          channel: 'EMAIL',
          enabled: false,
          mandatory: false,
        },
      ],
    });
    const updatePrefsSpy = vi
      .spyOn(portalService, 'updatePortalNotificationPreferences')
      .mockResolvedValue({
        preferences: [
          {
            notificationType: 'ORDER_CONFIRMED',
            channel: 'EMAIL',
            enabled: true,
            mandatory: true,
          },
          {
            notificationType: 'DELIVERY_COMPLETED',
            channel: 'EMAIL',
            enabled: true,
            mandatory: false,
          },
        ],
      });

    renderPortalPage('/portal/notifications');

    expect(await screen.findByText('Delivery DEL-001 Completed')).toBeInTheDocument();

    // Open notification detail drawer
    await user.click(screen.getByRole('button', { name: /details/i }));
    await waitFor(() => {
      expect(getDetailSpy).toHaveBeenCalledWith('n-1');
    });
    const drawer = await screen.findByRole('dialog');
    expect(within(drawer).getByText('Signed by Dawit Bekele.')).toBeInTheDocument();
    expect(within(drawer).getByRole('button', { name: /view related order/i })).toBeInTheDocument();
    await user.keyboard('{Escape}');

    // Mark single notification read and mark all read
    await user.click(screen.getByRole('button', { name: /^mark read$/i }));
    await waitFor(() => {
      expect(markReadSpy).toHaveBeenCalledWith('n-1');
    });

    await user.click(screen.getByRole('button', { name: /mark all read/i }));
    await waitFor(() => {
      expect(markAllSpy).toHaveBeenCalled();
    });

    // Switch to preferences tab -> mandatory switch disabled, optional switch editable
    await user.click(screen.getByRole('tab', { name: /notification preferences/i }));
    const mandatorySwitch = await screen.findByRole('switch', { name: /ORDER_CONFIRMED EMAIL/i });
    expect(mandatorySwitch).toBeDisabled();

    const optionalSwitch = screen.getByRole('switch', { name: /DELIVERY_COMPLETED EMAIL/i });
    expect(optionalSwitch).not.toBeDisabled();
    await user.click(optionalSwitch);
    await user.click(screen.getByRole('button', { name: /save preferences/i }));

    await waitFor(() => {
      expect(updatePrefsSpy).toHaveBeenCalledWith([
        { notificationType: 'ORDER_CONFIRMED', channel: 'EMAIL', enabled: true },
        { notificationType: 'DELIVERY_COMPLETED', channel: 'EMAIL', enabled: true },
      ]);
    });
  });

  it('redirects customer to /portal/auth/login with expired notice when portal session expires', async () => {
    vi.spyOn(portalService, 'listPortalNotifications').mockResolvedValue({
      items: [],
      page: 0,
      size: 5,
      totalElements: 0,
      totalPages: 1,
    });
    vi.spyOn(portalService, 'listPortalOrders').mockImplementation(async () => {
      await Promise.resolve();
      authSessionStore.notifyPortalSessionExpired();
      throw new NormalizedApiError({
        code: 'UNAUTHORIZED',
        message: 'Token expired',
        status: 401,
      });
    });

    renderPortalPage('/portal/orders');

    expect(await screen.findByRole('heading', { name: /customer portal sign in/i })).toBeInTheDocument();
    expect(screen.getByText(/session has expired/i)).toBeInTheDocument();
  });

  it('shows unread notification count badge and interactive popover in PortalHeader', async () => {
    const user = userEvent.setup();
    vi.spyOn(portalService, 'listPortalOrders').mockResolvedValue({
      items: [],
      page: 0,
      size: 6,
      totalElements: 0,
      totalPages: 1,
    });
    vi.spyOn(portalService, 'listPortalNotifications').mockResolvedValue({
      items: [
        {
          id: 'n-header-1',
          notificationType: 'ORDER_CONFIRMED',
          channel: 'IN_APP',
          subject: 'Order ORD-777 Confirmed',
          body: 'Stock reserved for 30 minutes.',
          status: 'SENT',
          readAt: null,
          createdAt: '2026-12-16T09:30:00Z',
          relatedEntityType: 'SalesOrder',
          relatedEntityId: 'ord-777',
        },
      ],
      page: 0,
      size: 5,
      totalElements: 1,
      totalPages: 1,
    });
    const markAllSpy = vi.spyOn(portalService, 'markAllPortalNotificationsRead').mockResolvedValue(1);

    renderPortalPage('/portal');

    const bellButton = await screen.findByRole('button', {
      name: /portal notifications \(1 unread\)/i,
    });
    await user.click(bellButton);

    const popover = await screen.findByRole('dialog');
    expect(within(popover).getAllByText('Order ORD-777 Confirmed').length).toBeGreaterThan(0);

    await user.click(within(popover).getByRole('button', { name: /mark all read/i }));
    await waitFor(() => {
      expect(markAllSpy).toHaveBeenCalled();
    });
  });
});

