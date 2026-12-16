import { createBrowserRouter } from 'react-router';
import { PERMISSIONS } from '../config/permissions';
import { CompanySelectionPage } from '../features/authentication/pages/CompanySelectionPage';
import { EmployeeLoginPage } from '../features/authentication/pages/EmployeeLoginPage';
import {
  EmployeeAcceptInvitationPage,
  EmployeeActivateAccountPage,
  EmployeeRegisterNoticePage,
} from '../features/authentication/pages/EmployeeOnboardingPages';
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
import { ProductsPage } from '../features/products/ProductsPage';
import { ProductDetailPage } from '../features/products/ProductDetailPage';
import { SuppliersPage } from '../features/suppliers/SuppliersPage';
import { InventoryBalancesPage } from '../features/inventory/InventoryBalancesPage';
import { InventoryAdjustmentsPage } from '../features/inventory/InventoryAdjustmentsPage';
import { StockTransfersPage } from '../features/inventory/StockTransfersPage';
import { CostingPage } from '../features/inventory/CostingPage';
import { PurchaseOrdersPage } from '../features/procurement/PurchaseOrdersPage';
import { GoodsReceiptsPage } from '../features/procurement/GoodsReceiptsPage';
import { CustomersPage } from '../features/customers/CustomersPage';
import { SalesOrdersPage } from '../features/orders/SalesOrdersPage';
import { CreateSalesOrderPage } from '../features/orders/CreateSalesOrderPage';
import { SalesOrderDetailPage } from '../features/orders/SalesOrderDetailPage';
import { PaymentsPage } from '../features/payments/PaymentsPage';
import { FulfillmentsPage } from '../features/fulfillment/FulfillmentsPage';
import { DeliveriesPage } from '../features/delivery/DeliveriesPage';
import { ReturnsPage } from '../features/returns/ReturnsPage';
import { NotificationsPage } from '../features/notifications/NotificationsPage';
import { AdminMonitoringPage } from '../features/notifications/AdminMonitoringPage';
import {
  CustomerPortalFoundationPage,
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
            <ProductsPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'products/:productId',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.PRODUCT_VIEW]}>
            <ProductDetailPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'inventory/balances',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.INVENTORY_VIEW]}>
            <InventoryBalancesPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'inventory/adjustments',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.INVENTORY_ADJUST, PERMISSIONS.INVENTORY_COUNT]}>
            <InventoryAdjustmentsPage />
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
            <StockTransfersPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'costing',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.INVENTORY_COST_VIEW]}>
            <CostingPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'procurement/orders',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.PURCHASE_ORDER_VIEW]}>
            <PurchaseOrdersPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'procurement/orders/:poId',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.PURCHASE_ORDER_VIEW]}>
            <PurchaseOrdersPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'procurement/orders/:poId/receive',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.GOODS_RECEIPT_CREATE, PERMISSIONS.PURCHASE_ORDER_VIEW]}>
            <GoodsReceiptsPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'procurement/receipts',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.GOODS_RECEIPT_CREATE, PERMISSIONS.PURCHASE_ORDER_VIEW]}>
            <GoodsReceiptsPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'suppliers',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.SUPPLIER_VIEW]}>
            <SuppliersPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'orders',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.ORDER_VIEW]}>
            <SalesOrdersPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'orders/new',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.ORDER_CREATE]}>
            <CreateSalesOrderPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'orders/:orderId',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.ORDER_VIEW]}>
            <SalesOrderDetailPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'customers',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.CUSTOMER_VIEW]}>
            <CustomersPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'payments',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.PAYMENT_VIEW]}>
            <PaymentsPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'returns',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.REFUND_VIEW]}>
            <ReturnsPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'returns/:returnId',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.REFUND_VIEW]}>
            <ReturnsPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'refunds',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.REFUND_VIEW]}>
            <ReturnsPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'fulfillments',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.FULFILLMENT_MANAGE, PERMISSIONS.ORDER_VIEW]}>
            <FulfillmentsPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'fulfillments/:fulfillmentId',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.FULFILLMENT_MANAGE, PERMISSIONS.ORDER_VIEW]}>
            <FulfillmentsPage />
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
            <DeliveriesPage />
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
            <DeliveriesPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'notifications',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.NOTIFICATION_VIEW]}>
            <NotificationsPage />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'notifications/preferences',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.NOTIFICATION_VIEW]}>
            <NotificationsPage />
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
            <ModuleRoutePlaceholderPage title="Organization" />
          </RequireEmployeeAuth>
        ),
      },
      {
        path: 'admin/users',
        element: (
          <RequireEmployeeAuth requiredAnyPermission={[PERMISSIONS.USER_VIEW, PERMISSIONS.USER_INVITE]}>
            <ModuleRoutePlaceholderPage title="Users & Invitations" />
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
            <AdminMonitoringPage />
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
            <ModuleRoutePlaceholderPage title="Tenant Companies" requiredPermission={PERMISSIONS.PLATFORM_COMPANY_VIEW} />
          </RequirePlatformAuth>
        ),
      },
      {
        path: 'users',
        element: (
          <RequirePlatformAuth requiredPermission={PERMISSIONS.PLATFORM_USER_VIEW}>
            <ModuleRoutePlaceholderPage title="Platform Users" requiredPermission={PERMISSIONS.PLATFORM_USER_VIEW} />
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
      { index: true, element: <CustomerPortalFoundationPage /> },
      {
        path: 'orders',
        element: (
          <ModuleRoutePlaceholderPage
            title="My Orders"
            description="Customer portal order history shell. Order workflows follow in later phases."
          />
        ),
      },
      {
        path: 'orders/new',
        element: (
          <ModuleRoutePlaceholderPage
            title="Place Order"
            description="SKU/variant order entry shell (customer catalog deferred in v1 per GAP-03)."
          />
        ),
      },
      {
        path: 'profile',
        element: (
          <ModuleRoutePlaceholderPage
            title="Profile & Addresses"
            description="Read-only linked customer profile and addresses shell (GAP-05)."
          />
        ),
      },
      { path: '*', element: <NotFoundPage returnTo="/portal" returnLabel="Return to Portal Home" /> },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);
