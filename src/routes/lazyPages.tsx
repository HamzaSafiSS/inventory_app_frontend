import { lazy, Suspense, type ReactNode } from 'react';
import { Skeleton } from '../components/feedback/Skeleton';

export const ProductsPage = lazy(() =>
  import('../features/products/ProductsPage').then((m) => ({ default: m.ProductsPage }))
);
export const ProductDetailPage = lazy(() =>
  import('../features/products/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
export const SuppliersPage = lazy(() =>
  import('../features/suppliers/SuppliersPage').then((m) => ({ default: m.SuppliersPage }))
);
export const InventoryBalancesPage = lazy(() =>
  import('../features/inventory/InventoryBalancesPage').then((m) => ({
    default: m.InventoryBalancesPage,
  }))
);
export const InventoryAdjustmentsPage = lazy(() =>
  import('../features/inventory/InventoryAdjustmentsPage').then((m) => ({
    default: m.InventoryAdjustmentsPage,
  }))
);
export const StockTransfersPage = lazy(() =>
  import('../features/inventory/StockTransfersPage').then((m) => ({
    default: m.StockTransfersPage,
  }))
);
export const CostingPage = lazy(() =>
  import('../features/inventory/CostingPage').then((m) => ({ default: m.CostingPage }))
);
export const PurchaseOrdersPage = lazy(() =>
  import('../features/procurement/PurchaseOrdersPage').then((m) => ({
    default: m.PurchaseOrdersPage,
  }))
);
export const GoodsReceiptsPage = lazy(() =>
  import('../features/procurement/GoodsReceiptsPage').then((m) => ({
    default: m.GoodsReceiptsPage,
  }))
);
export const CustomersPage = lazy(() =>
  import('../features/customers/CustomersPage').then((m) => ({ default: m.CustomersPage }))
);
export const SalesOrdersPage = lazy(() =>
  import('../features/orders/SalesOrdersPage').then((m) => ({ default: m.SalesOrdersPage }))
);
export const CreateSalesOrderPage = lazy(() =>
  import('../features/orders/CreateSalesOrderPage').then((m) => ({
    default: m.CreateSalesOrderPage,
  }))
);
export const SalesOrderDetailPage = lazy(() =>
  import('../features/orders/SalesOrderDetailPage').then((m) => ({
    default: m.SalesOrderDetailPage,
  }))
);
export const PaymentsPage = lazy(() =>
  import('../features/payments/PaymentsPage').then((m) => ({ default: m.PaymentsPage }))
);
export const FulfillmentsPage = lazy(() =>
  import('../features/fulfillment/FulfillmentsPage').then((m) => ({
    default: m.FulfillmentsPage,
  }))
);
export const DeliveriesPage = lazy(() =>
  import('../features/delivery/DeliveriesPage').then((m) => ({ default: m.DeliveriesPage }))
);
export const ReturnsPage = lazy(() =>
  import('../features/returns/ReturnsPage').then((m) => ({ default: m.ReturnsPage }))
);
export const NotificationsPage = lazy(() =>
  import('../features/notifications/NotificationsPage').then((m) => ({
    default: m.NotificationsPage,
  }))
);
export const AdminMonitoringPage = lazy(() =>
  import('../features/notifications/AdminMonitoringPage').then((m) => ({
    default: m.AdminMonitoringPage,
  }))
);
export const CompanyUsersPage = lazy(() =>
  import('../features/admin/CompanyUsersPage').then((m) => ({
    default: m.CompanyUsersPage,
  }))
);
export const OrganizationPage = lazy(() =>
  import('../features/organization/OrganizationPage').then((m) => ({
    default: m.OrganizationPage,
  }))
);
export const PortalOrdersPage = lazy(() =>
  import('../features/portal/PortalOrdersPage').then((m) => ({ default: m.PortalOrdersPage }))
);
export const PortalCreateOrderPage = lazy(() =>
  import('../features/portal/PortalCreateOrderPage').then((m) => ({
    default: m.PortalCreateOrderPage,
  }))
);
export const PortalOrderDetailPage = lazy(() =>
  import('../features/portal/PortalOrderDetailPage').then((m) => ({
    default: m.PortalOrderDetailPage,
  }))
);
export const PortalOrderTrackingPage = lazy(() =>
  import('../features/portal/PortalOrderTrackingPage').then((m) => ({
    default: m.PortalOrderTrackingPage,
  }))
);
export const PortalProfilePage = lazy(() =>
  import('../features/portal/PortalProfilePage').then((m) => ({ default: m.PortalProfilePage }))
);
export const PortalNotificationsPage = lazy(() =>
  import('../features/portal/PortalNotificationsPage').then((m) => ({
    default: m.PortalNotificationsPage,
  }))
);
export const PlatformCompaniesPage = lazy(() =>
  import('../features/platform/PlatformCompaniesPage').then((m) => ({
    default: m.PlatformCompaniesPage,
  }))
);
export const PlatformUsersPage = lazy(() =>
  import('../features/platform/PlatformUsersPage').then((m) => ({
    default: m.PlatformUsersPage,
  }))
);

export function RouteSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading module">
          <Skeleton variant="card" rows={2} />
          <Skeleton variant="table-row" rows={4} />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

