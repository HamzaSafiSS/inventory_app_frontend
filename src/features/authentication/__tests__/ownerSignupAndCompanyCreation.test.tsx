import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { PERMISSIONS } from '../../../config/permissions';
import { appRoutes } from '../../../routes/router';
import { authService } from '../../../services/authService';
import { authSessionStore } from '../../../services/authSessionStore';
import { companyService } from '../../../services/companyService';
import * as healthService from '../../../services/healthService';
import { organizationService } from '../../../services/organizationService';
import { createTestQueryClient } from '../../../test/test-utils';

function renderAtRoute(
  initialEntry: string,
  employeeInitial?: Parameters<typeof AppProviders>[0]['employeeAuthInitialState']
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

describe('Company Owner Signup and Company Creation UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    authSessionStore.resetAllForTest();
    vi.spyOn(organizationService, 'getHierarchy').mockResolvedValue([]);
    vi.spyOn(healthService, 'fetchSystemHealth').mockResolvedValue({
      success: true,
      message: 'OK',
      timestamp: '2026-12-18T12:00:00Z',
      errors: null,
      data: {
        application: 'Enterprise Inventory',
        status: 'UP',
        databaseStatus: 'UP',
        defaultCurrency: 'ETB',
        checkedAt: '2026-12-18T12:00:00Z',
      },
    });
  });

  it('allows a Company Owner to sign up from /auth/signup and proceed to login', async () => {
    const user = userEvent.setup();
    const registerSpy = vi.spyOn(authService, 'registerOwner').mockResolvedValue({
      id: 'owner-1',
      fullName: 'Selam Owner',
      email: 'selam@acme.et',
      phoneNumber: '+251911223344',
      actorType: 'INTERNAL_USER',
      accountStatus: 'ACTIVE',
      emailVerified: true,
      companyOwner: true,
    });

    renderAtRoute('/auth/login');
    await user.click(screen.getByRole('link', { name: /sign up as company owner/i }));

    expect(await screen.findByRole('heading', { name: /company owner sign up/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/full name/i), 'Selam Owner');
    await user.type(screen.getByLabelText(/work email/i), 'selam@acme.et');
    await user.type(screen.getByLabelText(/phone number/i), '+251911223344');
    await user.type(screen.getByLabelText(/^password/i), 'OwnerPass!2026');
    await user.type(screen.getByLabelText(/confirm password/i), 'OwnerPass!2026');
    await user.click(screen.getByRole('button', { name: /create owner account/i }));

    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledWith({
        fullName: 'Selam Owner',
        email: 'selam@acme.et',
        phoneNumber: '+251911223344',
        password: 'OwnerPass!2026',
      });
    });

    expect(await screen.findByText(/company owner account created/i)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /continue to sign in/i }));
    expect(await screen.findByRole('heading', { name: /sign in to workspace/i })).toBeInTheDocument();
  });

  it('redirects an unauthenticated user on /companies/new to /auth/login', () => {
    renderAtRoute('/companies/new', { status: 'unauthenticated', accessToken: null });
    expect(screen.getByRole('heading', { name: /sign in to workspace/i })).toBeInTheDocument();
  });

  it('blocks non-owner internal employees from creating a company at /companies/new', () => {
    renderAtRoute('/companies/new', {
      status: 'authenticated',
      accessToken: 'jwt-staff',
      user: {
        id: 'staff-1',
        fullName: 'Regular Staff',
        email: 'staff@acme.et',
        phoneNumber: null,
        actorType: 'INTERNAL_USER',
        accountStatus: 'ACTIVE',
        emailVerified: true,
        companyOwner: false,
      },
      activeCompany: null,
      memberships: [],
      permissions: [],
      requiresCompanySelection: false,
    });

    expect(screen.getByRole('heading', { name: /company owner access required/i })).toBeInTheDocument();
  });

  it('redirects an authenticated Company Owner with zero companies to /companies/new and activates the created company', async () => {
    const user = userEvent.setup();
    const createCompanySpy = vi.spyOn(companyService, 'createCompany').mockResolvedValue({
      id: 'comp-new',
      companyCode: 'SELAM',
      companyName: 'Selam Trading PLC',
      legalName: null,
      businessRegistrationNumber: null,
      taxIdentificationNumber: null,
      email: 'info@selam.et',
      phoneNumber: null,
      address: null,
      defaultCurrency: 'ETB',
      defaultLanguage: 'en',
      status: 'ACTIVE',
      createdAt: '2026-12-18T12:00:00Z',
    });

    const switchCompanySpy = vi.spyOn(authService, 'switchActiveCompany').mockResolvedValue({
      tokenType: 'Bearer',
      accessToken: 'jwt-owner-scoped',
      expiresInSeconds: 900,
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
        companyId: 'comp-new',
        companyCode: 'SELAM',
        companyName: 'Selam Trading PLC',
        membershipId: 'mem-owner-1',
        roles: ['COMPANY_OWNER'],
        permissions: [PERMISSIONS.COMPANY_VIEW],
        companyWideLocationAccess: true,
        allowedBranchIds: [],
        allowedWarehouseIds: [],
      },
      memberships: [
        {
          membershipId: 'mem-owner-1',
          companyId: 'comp-new',
          companyCode: 'SELAM',
          companyName: 'Selam Trading PLC',
          companyStatus: 'ACTIVE',
          membershipStatus: 'ACTIVE',
          joinedAt: '2026-12-18T12:00:00Z',
          roles: ['COMPANY_OWNER'],
        },
      ],
      requiresCompanySelection: false,
    });

    renderAtRoute('/', {
      status: 'authenticated',
      accessToken: 'jwt-owner-unscoped',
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
      activeCompany: null,
      memberships: [],
      permissions: [],
      requiresCompanySelection: false,
    });

    expect(await screen.findByRole('heading', { name: /create your company/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/company code/i), 'SELAM');
    await user.type(screen.getByLabelText(/company name/i), 'Selam Trading PLC');
    await user.type(screen.getByLabelText(/company email/i), 'info@selam.et');
    await user.click(screen.getByRole('button', { name: /create company/i }));

    await waitFor(() => {
      expect(createCompanySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          companyCode: 'SELAM',
          companyName: 'Selam Trading PLC',
          email: 'info@selam.et',
        })
      );
      expect(switchCompanySpy).toHaveBeenCalledWith({ companyId: 'comp-new' });
    });

    expect(await screen.findByRole('heading', { name: /operational dashboard/i })).toBeInTheDocument();
  });
});

