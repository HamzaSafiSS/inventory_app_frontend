import {
  Activity,
  BarChart3,
  Boxes,
  Building2,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileSearch,
  LayoutDashboard,
  Package,
  PackageCheck,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import type { NavGroupConfig, NavItemConfig } from '../components/navigation/NavItem';
import { PERMISSIONS, hasAnyPermission } from './permissions';

interface PermissionNavItemSpec extends NavItemConfig {
  requiredAny?: readonly string[];
}

interface PermissionNavGroupSpec {
  id: string;
  title: string;
  items: PermissionNavItemSpec[];
}

const EMPLOYEE_NAV_SPEC: PermissionNavGroupSpec[] = [
  {
    id: 'home',
    title: 'Home',
    items: [
      { id: 'overview', label: 'Overview', to: '/', icon: LayoutDashboard, end: true },
    ],
  },
  {
    id: 'catalog-inventory',
    title: 'Catalog & Inventory',
    items: [
      {
        id: 'products',
        label: 'Products & Variants',
        to: '/products',
        icon: Package,
        requiredAny: [PERMISSIONS.PRODUCT_VIEW],
      },
      {
        id: 'inventory-balances',
        label: 'Stock Balances',
        to: '/inventory/balances',
        icon: Boxes,
        requiredAny: [PERMISSIONS.INVENTORY_VIEW],
      },
      {
        id: 'inventory-adjustments',
        label: 'Adjustments & Counts',
        to: '/inventory/adjustments',
        icon: SlidersHorizontal,
        requiredAny: [PERMISSIONS.INVENTORY_ADJUST, PERMISSIONS.INVENTORY_COUNT],
      },
      {
        id: 'inventory-transfers',
        label: 'Stock Transfers',
        to: '/inventory/transfers',
        icon: Truck,
        requiredAny: [
          PERMISSIONS.STOCK_TRANSFER_CREATE,
          PERMISSIONS.STOCK_TRANSFER_DISPATCH,
          PERMISSIONS.STOCK_TRANSFER_RECEIVE,
        ],
      },
      {
        id: 'inventory-costing',
        label: 'FIFO Costing',
        to: '/costing',
        icon: TrendingUp,
        requiredAny: [PERMISSIONS.INVENTORY_COST_VIEW],
      },
    ],
  },
  {
    id: 'procurement',
    title: 'Procurement & Suppliers',
    items: [
      {
        id: 'purchase-orders',
        label: 'Purchase Orders',
        to: '/procurement/orders',
        icon: ClipboardList,
        requiredAny: [PERMISSIONS.PURCHASE_ORDER_VIEW],
      },
      {
        id: 'goods-receipts',
        label: 'Goods Receipts',
        to: '/procurement/receipts',
        icon: PackageCheck,
        requiredAny: [PERMISSIONS.GOODS_RECEIPT_CREATE, PERMISSIONS.PURCHASE_ORDER_VIEW],
      },
      {
        id: 'suppliers',
        label: 'Suppliers',
        to: '/suppliers',
        icon: Building2,
        requiredAny: [PERMISSIONS.SUPPLIER_VIEW],
      },
    ],
  },
  {
    id: 'sales-finance',
    title: 'Sales & Finance',
    items: [
      {
        id: 'sales-orders',
        label: 'Sales Orders',
        to: '/orders',
        icon: ShoppingCart,
        requiredAny: [PERMISSIONS.ORDER_VIEW],
      },
      {
        id: 'customers',
        label: 'Customers',
        to: '/customers',
        icon: Users,
        requiredAny: [PERMISSIONS.CUSTOMER_VIEW],
      },
      {
        id: 'payments',
        label: 'Payments',
        to: '/payments',
        icon: Wallet,
        requiredAny: [PERMISSIONS.PAYMENT_VIEW],
      },
      {
        id: 'returns',
        label: 'Returns & Refunds',
        to: '/returns',
        icon: RotateCcw,
        requiredAny: [PERMISSIONS.REFUND_VIEW],
      },
    ],
  },
  {
    id: 'fulfillment-delivery',
    title: 'Fulfillment & Delivery',
    items: [
      {
        id: 'fulfillments',
        label: 'Fulfillments',
        to: '/fulfillments',
        icon: ClipboardCheck,
        requiredAny: [PERMISSIONS.FULFILLMENT_MANAGE, PERMISSIONS.ORDER_VIEW],
      },
      {
        id: 'deliveries',
        label: 'Deliveries',
        to: '/deliveries',
        icon: Truck,
        requiredAny: [
          PERMISSIONS.DELIVERY_VIEW,
          PERMISSIONS.DELIVERY_MANAGE,
          PERMISSIONS.DELIVERY_ASSIGNED_UPDATE,
        ],
      },
    ],
  },
  {
    id: 'reports',
    title: 'Reports',
    items: [
      {
        id: 'reports-hub',
        label: 'Reports (Planned)',
        to: '/reports',
        icon: BarChart3,
        requiredAny: [PERMISSIONS.REPORT_VIEW],
      },
    ],
  },
  {
    id: 'administration',
    title: 'Administration',
    items: [
      {
        id: 'organization',
        label: 'Organization',
        to: '/admin/organization',
        icon: Building2,
        requiredAny: [
          PERMISSIONS.COMPANY_VIEW,
          PERMISSIONS.BRANCH_VIEW,
          PERMISSIONS.WAREHOUSE_VIEW,
          PERMISSIONS.LOCATION_ASSIGNMENT_VIEW,
        ],
      },
      {
        id: 'users',
        label: 'Users & Invitations',
        to: '/admin/users',
        icon: Users,
        requiredAny: [PERMISSIONS.USER_VIEW, PERMISSIONS.USER_INVITE],
      },
      {
        id: 'roles',
        label: 'Roles & Permissions',
        to: '/admin/roles',
        icon: ShieldCheck,
        requiredAny: [PERMISSIONS.ROLE_VIEW, PERMISSIONS.PERMISSION_VIEW],
      },
      {
        id: 'settings',
        label: 'Company Settings',
        to: '/admin/settings',
        icon: Settings,
        requiredAny: [PERMISSIONS.COMPANY_SETTINGS_MANAGE],
      },
      {
        id: 'monitoring',
        label: 'Jobs & Notifications',
        to: '/admin/monitoring',
        icon: Activity,
        requiredAny: [PERMISSIONS.BACKGROUND_JOB_VIEW, PERMISSIONS.NOTIFICATION_MANAGE],
      },
      {
        id: 'audit',
        label: 'Audit Logs',
        to: '/admin/audit',
        icon: FileSearch,
        requiredAny: [PERMISSIONS.AUDIT_VIEW],
      },
    ],
  },
];

const PLATFORM_NAV_SPEC: PermissionNavGroupSpec[] = [
  {
    id: 'platform-core',
    title: 'Platform Administration',
    items: [
      { id: 'platform-overview', label: 'Platform Overview', to: '/platform', icon: LayoutDashboard, end: true },
      {
        id: 'platform-companies',
        label: 'Tenant Companies',
        to: '/platform/companies',
        icon: Building2,
        requiredAny: [PERMISSIONS.PLATFORM_COMPANY_VIEW],
      },
      {
        id: 'platform-users',
        label: 'Platform Users',
        to: '/platform/users',
        icon: Users,
        requiredAny: [PERMISSIONS.PLATFORM_USER_VIEW],
      },
      {
        id: 'platform-monitoring',
        label: 'Jobs & Outbox',
        to: '/platform/monitoring',
        icon: Activity,
        requiredAny: [PERMISSIONS.PLATFORM_BACKGROUND_JOB_VIEW],
      },
      {
        id: 'platform-audit',
        label: 'Platform Audit',
        to: '/platform/audit',
        icon: FileSearch,
        requiredAny: [PERMISSIONS.PLATFORM_AUDIT_VIEW],
      },
      {
        id: 'platform-permissions',
        label: 'Permissions',
        to: '/platform/permissions',
        icon: CreditCard,
        requiredAny: [PERMISSIONS.PLATFORM_COMPANY_VIEW, PERMISSIONS.PLATFORM_CONFIG_MANAGE],
      },
    ],
  },
];

function filterNavGroups(
  spec: PermissionNavGroupSpec[],
  grantedPermissions: readonly string[]
): NavGroupConfig[] {
  if (!grantedPermissions || grantedPermissions.length === 0) {
    return [];
  }

  return spec
    .map((group) => {
      const visibleItems = group.items.filter((item) => {
        if (!item.requiredAny || item.requiredAny.length === 0) {
          return true;
        }
        return hasAnyPermission(grantedPermissions, item.requiredAny);
      });
      return {
        id: group.id,
        title: group.title,
        items: visibleItems.map((item) => ({
          id: item.id,
          label: item.label,
          to: item.to,
          icon: item.icon,
          end: item.end,
          badge: item.badge,
        })),
      };
    })
    .filter((group) => group.items.length > 0);
}

/**
 * Builds employee workspace navigation strictly from explicit backend permissions.
 * Returns empty array (deny-by-default) when permissions are unavailable or actor is SUPER_ADMIN.
 */
export function buildEmployeeNavigation(
  permissions: readonly string[],
  actorType?: string
): NavGroupConfig[] {
  if (actorType === 'SUPER_ADMIN' || actorType === 'CUSTOMER_PORTAL') {
    return [];
  }
  return filterNavGroups(EMPLOYEE_NAV_SPEC, permissions);
}

/**
 * Builds platform administration navigation strictly for SUPER_ADMIN with PLATFORM_* permissions.
 */
export function buildPlatformNavigation(
  permissions: readonly string[],
  actorType?: string
): NavGroupConfig[] {
  if (actorType !== 'SUPER_ADMIN') {
    return [];
  }
  return filterNavGroups(PLATFORM_NAV_SPEC, permissions);
}

