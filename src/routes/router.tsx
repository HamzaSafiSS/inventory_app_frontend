import { createBrowserRouter } from 'react-router';
import { PERMISSIONS } from '../config/permissions';
import { CompanySelectionPage } from '../features/authentication/pages/CompanySelectionPage';
import { EmployeeLoginPage } from '../features/authentication/pages/EmployeeLoginPage';
import {
  EmployeeAcceptInvitationPage,
  EmployeeActivateAccountPage,
  EmployeeRegisterNoticePage,
} from '../features/authentication/pages/EmployeeOnboardingPages';
import { OwnerSignupPage } from '../features/authentication/pages/OwnerSignupPage';
import { CreateCompanyPage } from '../features/company';
import {
  EmployeeForgotPasswordPage,
  EmployeeResetPasswordPage,
} from '../features/authentication/pages/EmployeeRecoveryPages';
import {
  PortalForgotPasswordPage,
  PortalLoginPage,
  PortalRegisterPage,
  PortalResetPasswordPage,
} from '../features/authentication/pages/portal/PortalAuthPages';
import { AppLayout } from '../layouts/AppLayout';
import { PlatformLayout } from '../layouts/PlatformLayout';
import { PortalLayout } from '../layouts/PortalLayout';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { PortalDashboardPage } from '../features/portal/PortalDashboardPage';
import {
  ModuleRoutePlaceholderPage,
  NotFoundPage,
  PlatformFoundationPage,
} from './PortalAndFallbackPages';
import {
  RedirectIfEmployeeAuthenticated,
  RedirectIfPortalAuthenticated,
  RequireEmployeeAuth,
  RequirePlatformAuth,
  RequirePortalAuth,
} from './guards';
import {
  AdminMonitoringPage,
  CompanyUsersPage,
  CostingPage,
  CreateSalesOrderPage,
  CustomersPage,
  DeliveriesPage,
  FulfillmentsPage,
  GoodsReceiptsPage,
  InventoryAdjustmentsPage,
  InventoryBalancesPage,
  NotificationsPage,
  OrganizationPage,
  PaymentsPage,
  PlatformCompaniesPage,
  PlatformUsersPage,
  PortalCreateOrderPage,
  PortalNotificationsPage,
  PortalOrderDetailPage,
  PortalOrderTrackingPage,
  PortalOrdersPage,
  PortalProfilePage,
  ProductDetailPage,
  ProductsPage,
  PurchaseOrdersPage,
  ReturnsPage,
  RouteSuspense,
  SalesOrderDetailPage,
  SalesOrdersPage,
  StockTransfersPage,
  SuppliersPage,
} from './lazyPages';

export const appRoutes = [
  // Internal & Platform Auth Routes
  {
    path: '/auth/login',
    element: (
      <RedirectIfEmployeeAuthenticated>
        <EmployeeLoginPage />
      </RedirectIfEmployeeAuthenticated>
    ),
  },
  { path: '/auth/register', element: <EmployeeRegisterNoticePage /> },
  {
    path: '/auth/signup',
    element: (
      <RedirectIfEmployeeAuthenticated>
        <OwnerSignupPage />
      </RedirectIfEmployeeAuthenticated>
    ),
  },
  { path: '/auth/forgot-password', element: <EmployeeForgotPasswordPage /> },
  { path: '/auth/reset-password', element: <EmployeeResetPasswordPage /> },
  { path: '/auth/activate', element: <EmployeeActivateAccountPage /> },
  { path: '/auth/accept-invitation', element: <EmployeeAcceptInvitationPage /> },
  {
    path: '/select-company',
    element: (
      <RequireEmployeeAuth requireActiveCompany={false}>
        <CompanySelectionPage />
      </RequireEmployeeAuth>
    ),
  },
  {
    path: '/companies/new',
    element: (
      <RequireEmployeeAuth requireActiveCompany={false}>
        <CreateCompanyPage />
      </RequireEmployeeAuth>
    ),
  },

  // Protected Employee Workspace Routes
  {
    path: '/',
    element: (
      <RequireEmployeeAuth>
        <AppLayout />
      </RequireEmployeeAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      {
        path: 'products',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.PRODUCT_VIEW]}>
            <RouteSuspense>
              <ProductsPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'products/:productId',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.PRODUCT_VIEW]}>
            <RouteSuspense>
              <ProductDetailPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'inventory/balances',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.INVENTORY_VIEW]}>
            <RouteSuspense>
              <InventoryBalancesPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'inventory/adjustments',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.INVENTORY_ADJUST, PERMISSIONS.INVENTORY_COUNT]}>
            <RouteSuspense>
              <InventoryAdjustmentsPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'inventory/transfers',
        element: (
          <RequireEmployeeAuth
            requiredAnyPermission={[
              PERMISSIONS.INVENTORY_VIEW,
              PERMISSIONS.STOCK_TRANSFER_CREATE,
              PERMISSIONS.STOCK_TRANSFER_DISPATCH,
              PERMISSIONS.STOCK_TRANSFER_RECEIVE,
            ]}
          >
            <RouteSuspense>
              <StockTransfersPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'costing',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.INVENTORY_COST_VIEW]}>
            <RouteSuspense>
              <CostingPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'procurement/orders',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.PURCHASE_ORDER_VIEW]}>
            <RouteSuspense>
              <PurchaseOrdersPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'procurement/orders/:poId',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.PURCHASE_ORDER_VIEW]}>
            <RouteSuspense>
              <PurchaseOrdersPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'procurement/orders/:poId/receive',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.GOODS_RECEIPT_CREATE, PERMISSIONS.PURCHASE_ORDER_VIEW]}>
            <RouteSuspense>
              <GoodsReceiptsPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'procurement/receipts',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.GOODS_RECEIPT_CREATE, PERMISSIONS.PURCHASE_ORDER_VIEW]}>
            <RouteSuspense>
              <GoodsReceiptsPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'suppliers',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.SUPPLIER_VIEW]}>
            <RouteSuspense>
              <SuppliersPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'orders',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.ORDER_VIEW]}>
            <RouteSuspense>
              <SalesOrdersPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'orders/new',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.ORDER_CREATE]}>
            <RouteSuspense>
              <CreateSalesOrderPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'orders/:orderId',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.ORDER_VIEW]}>
            <RouteSuspense>
              <SalesOrderDetailPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'customers',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.CUSTOMER_VIEW]}>
            <RouteSuspense>
              <CustomersPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'payments',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.PAYMENT_VIEW]}>
            <RouteSuspense>
              <PaymentsPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'returns',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.REFUND_VIEW]}>
            <RouteSuspense>
              <ReturnsPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'returns/:returnId',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.REFUND_VIEW]}>
            <RouteSuspense>
              <ReturnsPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'refunds',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.REFUND_VIEW]}>
            <RouteSuspense>
              <ReturnsPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'fulfillments',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.FULFILLMENT_MANAGE, PERMISSIONS.ORDER_VIEW]}>
            <RouteSuspense>
              <FulfillmentsPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'fulfillments/:fulfillmentId',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.FULFILLMENT_MANAGE, PERMISSIONS.ORDER_VIEW]}>
            <RouteSuspense>
              <FulfillmentsPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'deliveries',
        element: (
          <RequireEmployeeAuth
            requiredAnyPermission={[
              PERMISSIONS.DELIVERY_VIEW,
              PERMISSIONS.DELIVERY_MANAGE,
              PERMISSIONS.DELIVERY_ASSIGNED_UPDATE,
            ]}
          >
            <RouteSuspense>
              <DeliveriesPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'deliveries/:deliveryId',
        element: (
          <RequireEmployeeAuth
            requiredAnyPermission={[
              PERMISSIONS.DELIVERY_VIEW,
              PERMISSIONS.DELIVERY_MANAGE,
              PERMISSIONS.DELIVERY_ASSIGNED_UPDATE,
            ]}
          >
            <RouteSuspense>
              <DeliveriesPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'notifications',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.NOTIFICATION_VIEW]}>
            <RouteSuspense>
              <NotificationsPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'notifications/preferences',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.NOTIFICATION_VIEW]}>
            <RouteSuspense>
              <NotificationsPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'reports',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.REPORT_VIEW]}>
            <ModuleRoutePlaceholderPage
              title="Reports (Deferred)"
              description="Analytical reporting endpoints are deferred beyond Version 1.0 (GAP-01)."
              requiredPermission={PERMISSIONS.REPORT_VIEW}
            />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'admin/organization',
        element: (
          <RequireEmployeeAuth
            requiredAnyPermission={[
              PERMISSIONS.COMPANY_VIEW,
              PERMISSIONS.BRANCH_VIEW,
              PERMISSIONS.WAREHOUSE_VIEW,
              PERMISSIONS.LOCATION_ASSIGNMENT_VIEW,
            ]}
          >
            <RouteSuspense>
              <OrganizationPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'admin/users',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.USER_VIEW, PERMISSIONS.USER_INVITE]}>
            <RouteSuspense>
              <CompanyUsersPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'admin/roles',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.ROLE_VIEW, PERMISSIONS.PERMISSION_VIEW]}>
            <ModuleRoutePlaceholderPage title="Roles & Permissions" />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'admin/settings',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.COMPANY_SETTINGS_MANAGE]}>
            <ModuleRoutePlaceholderPage title="Company Settings" />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'admin/monitoring',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.BACKGROUND_JOB_VIEW, PERMISSIONS.NOTIFICATION_MANAGE]}>
            <RouteSuspense>
              <AdminMonitoringPage />
            </RouteSuspense>
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'admin/audit',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.AUDIT_VIEW]}>
            <ModuleRoutePlaceholderPage title="Audit Logs" />
          </RequireEmployeeAuth>
        ),
      },
      { path: '*', element: <NotFoundPage returnTo="/" returnLabel="Return to Workspace" /> },
    ],
  },

  // Isolated Platform Administration Routes
  {
    path: '/platform',
    element: (
      <RequirePlatformAuth>
        <PlatformLayout />
      </RequirePlatformAuth>
    ),
    children: [
      { index: true, element: <PlatformFoundationPage /> },
      {
        path: 'companies',
        element: (
          <RequirePlatformAuth requiredPermission={PERMISSIONS.PLATFORM_COMPANY_VIEW}>
            <RouteSuspense>
              <PlatformCompaniesPage />
            </RouteSuspense>
          </RequirePlatformAuth>
        ),
      },
      {
        path: 'users',
        element: (
          <RequirePlatformAuth requiredPermission={PERMISSIONS.PLATFORM_USER_VIEW}>
            <RouteSuspense>
              <PlatformUsersPage />
            </RouteSuspense>
          </RequirePlatformAuth>
        ),
      },
      {
        path: 'monitoring',
        element: (
          <RequirePlatformAuth requiredPermission={PERMISSIONS.PLATFORM_BACKGROUND_JOB_VIEW}>
            <ModuleRoutePlaceholderPage title="Platform Background & Outbox" requiredPermission={PERMISSIONS.PLATFORM_BACKGROUND_JOB_VIEW} />
          </RequirePlatformAuth>
        ),
      },
      {
        path: 'audit',
        element: (
          <RequirePlatformAuth requiredPermission={PERMISSIONS.PLATFORM_AUDIT_VIEW}>
            <ModuleRoutePlaceholderPage title="Platform Audit Logs" requiredPermission={PERMISSIONS.PLATFORM_AUDIT_VIEW} />
          </RequirePlatformAuth>
        ),
      },
      {
        path: 'permissions',
        element: (
          <RequirePlatformAuth requiredPermission={PERMISSIONS.PLATFORM_CONFIG_MANAGE}>
            <ModuleRoutePlaceholderPage
              title="Platform Permissions"
              requiredPermission={PERMISSIONS.PLATFORM_CONFIG_MANAGE}
            />
          </RequirePlatformAuth>
        ),
      },
      { path: '*', element: <NotFoundPage returnTo="/platform" returnLabel="Return to Platform Overview" /> },
    ],
  },

  // Isolated Customer Portal Auth & Workspace Routes
  {
    path: '/portal/auth/login',
    element: (
      <RedirectIfPortalAuthenticated>
        <PortalLoginPage />
      </RedirectIfPortalAuthenticated>
    ),
  },
  {
    path: '/portal/auth/register',
    element: (
      <RedirectIfPortalAuthenticated>
        <PortalRegisterPage />
      </RedirectIfPortalAuthenticated>
    ),
  },
  { path: '/portal/auth/forgot-password', element: <PortalForgotPasswordPage /> },
  { path: '/portal/auth/reset-password', element: <PortalResetPasswordPage /> },
  {
    path: '/portal',
    element: (
      <RequirePortalAuth>
        <PortalLayout />
      </RequirePortalAuth>
    ),
    children: [
      { index: true, element: <PortalDashboardPage /> },
      {
        path: 'orders',
        element: (
          <RouteSuspense>
            <PortalOrdersPage />
          </RouteSuspense>
        ),
      },
      {
        path: 'orders/new',
        element: (
          <RouteSuspense>
            <PortalCreateOrderPage />
          </RouteSuspense>
        ),
      },
      {
        path: 'orders/:orderId',
        element: (
          <RouteSuspense>
            <PortalOrderDetailPage />
          </RouteSuspense>
        ),
      },
      {
        path: 'orders/:orderId/tracking',
        element: (
          <RouteSuspense>
            <PortalOrderTrackingPage />
          </RouteSuspense>
        ),
      },
      {
        path: 'profile',
        element: (
          <RouteSuspense>
            <PortalProfilePage />
          </RouteSuspense>
        ),
      },
      {
        path: 'notifications',
        element: (
          <RouteSuspense>
            <PortalNotificationsPage />
          </RouteSuspense>
        ),
      },
      {
        path: 'notifications/preferences',
        element: (
          <RouteSuspense>
            <PortalNotificationsPage />
          </RouteSuspense>
        ),
      },
      { path: '*', element: <NotFoundPage returnTo="/portal" returnLabel="Return to Portal Home" /> },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);
