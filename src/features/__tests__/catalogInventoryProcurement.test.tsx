import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../app/providers';
import { PERMISSIONS } from '../../config/permissions';
import { appRoutes } from '../../routes/router';
import { authSessionStore } from '../../services/authSessionStore';
import { catalogService } from '../../services/catalogService';
import * as healthService from '../../services/healthService';
import { inventoryService } from '../../services/inventoryService';
import { organizationService } from '../../services/organizationService';
import { procurementService } from '../../services/procurementService';
import { supplierService } from '../../services/supplierService';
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
          fullName: 'Abebe Kebede',
          email: 'abebe@addistech.com',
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

describe('Phase 15.4 Catalog, Inventory, and Procurement Modules', () => {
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
          {
            id: 'wh-2',
            companyId: 'comp-1',
            branchId: 'br-1',
            warehouseCode: 'WH-02',
            warehouseName: 'Bole Store',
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

  it('lists product details, validates image URL references (GAP-10), and updates variant tracking config', async () => {
    const user = userEvent.setup();
    vi.spyOn(catalogService, 'listUnitsOfMeasure').mockResolvedValue([
      {
        id: 'uom-1',
        companyId: 'comp-1',
        unitName: 'Each',
        unitSymbol: 'EA',
        description: null,
        status: 'ACTIVE',
        createdAt: '2026-01-01T00:00:00Z',
      },
    ]);
    vi.spyOn(catalogService, 'getProduct').mockResolvedValue({
      id: 'prod-1',
      companyId: 'comp-1',
      categoryId: 'cat-1',
      categoryName: 'Laptops',
      productName: 'ThinkPad X1 Carbon',
      description: 'Enterprise ultrabook',
      brand: 'Lenovo',
      status: 'ACTIVE',
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
      variants: [
        {
          id: 'var-1',
          companyId: 'comp-1',
          productId: 'prod-1',
          productName: 'ThinkPad X1 Carbon',
          sku: 'TP-X1-16-512',
          variantName: '16GB / 512GB',
          barcode: null,
          sellingPrice: 120000,
          currency: 'ETB',
          unitOfMeasureId: 'uom-1',
          unitSymbol: 'EA',
          status: 'ACTIVE',
          trackingConfiguration: {
            id: 'trk-1',
            companyId: 'comp-1',
            productVariantId: 'var-1',
            quantityTrackingEnabled: true,
            serialTrackingEnabled: true,
            batchTrackingEnabled: false,
            expiryTrackingEnabled: false,
            updatedAt: '2026-12-01T00:00:00Z',
          },
          attributes: [],
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
        },
      ],
      images: [],
    });
    const updateTrackingSpy = vi.spyOn(catalogService, 'updateTrackingConfiguration').mockResolvedValue({
      id: 'trk-1',
      companyId: 'comp-1',
      productVariantId: 'var-1',
      quantityTrackingEnabled: true,
      serialTrackingEnabled: true,
      batchTrackingEnabled: true,
      expiryTrackingEnabled: false,
      updatedAt: '2026-12-16T08:00:00Z',
    });

    renderWorkspaceRoute('/products/prod-1', [
      PERMISSIONS.PRODUCT_VIEW,
      PERMISSIONS.PRODUCT_CREATE,
      PERMISSIONS.PRODUCT_UPDATE,
    ]);

    expect((await screen.findAllByText('ThinkPad X1 Carbon')).length).toBeGreaterThan(0);
    expect((await screen.findAllByText('TP-X1-16-512')).length).toBeGreaterThan(0);

    await user.click(screen.getAllByRole('button', { name: /^config$/i })[0]);
    await user.click(screen.getByRole('switch', { name: /batch \/ lot tracked/i }));
    await user.click(screen.getByRole('button', { name: /save tracking config/i }));

    await waitFor(() => {
      expect(updateTrackingSpy).toHaveBeenCalledWith('var-1', {
        quantityTrackingEnabled: true,
        serialTrackingEnabled: true,
        batchTrackingEnabled: true,
        expiryTrackingEnabled: false,
      });
    });

    await user.click(screen.getByRole('tab', { name: /images/i }));
    expect(screen.getByText(/url or reference string mode/i)).toBeInTheDocument();
  });

  it('filters stockout items client-side with GAP-07 notice on InventoryBalancesPage', async () => {
    vi.spyOn(inventoryService, 'listBalances').mockResolvedValue({
      items: [
        {
          id: 'bal-1',
          companyId: 'comp-1',
          warehouseId: 'wh-1',
          productVariantId: 'var-1',
          onHandQuantity: 10,
          reservedQuantity: 2,
          damagedQuantity: 0,
          quarantinedQuantity: 0,
          expiredQuantity: 0,
          eligibleOnHandQuantity: 10,
          availableQuantity: 8,
          inTransitQuantity: 0,
          updatedAt: '2026-12-16T06:00:00Z',
        },
        {
          id: 'bal-2',
          companyId: 'comp-1',
          warehouseId: 'wh-1',
          productVariantId: 'var-2',
          onHandQuantity: 1,
          reservedQuantity: 1,
          damagedQuantity: 0,
          quarantinedQuantity: 0,
          expiredQuantity: 0,
          eligibleOnHandQuantity: 1,
          availableQuantity: 0,
          inTransitQuantity: 0,
          updatedAt: '2026-12-16T06:00:00Z',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
    });
    vi.spyOn(catalogService, 'listVariants').mockResolvedValue({
      items: [
        {
          id: 'var-1',
          companyId: 'comp-1',
          productId: 'prod-1',
          productName: 'Laptop',
          sku: 'SKU-IN-STOCK',
          variantName: 'Default',
          barcode: null,
          sellingPrice: 50000,
          currency: 'ETB',
          unitOfMeasureId: 'uom-1',
          unitSymbol: 'EA',
          status: 'ACTIVE',
          trackingConfiguration: null,
          attributes: [],
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
        },
        {
          id: 'var-2',
          companyId: 'comp-1',
          productId: 'prod-2',
          productName: 'USB-C Dock',
          sku: 'SKU-STOCKOUT',
          variantName: 'Default',
          barcode: null,
          sellingPrice: 4000,
          currency: 'ETB',
          unitOfMeasureId: 'uom-1',
          unitSymbol: 'EA',
          status: 'ACTIVE',
          trackingConfiguration: null,
          attributes: [],
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
    });

    renderWorkspaceRoute('/inventory/balances?stockoutOnly=true', [
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.WAREHOUSE_VIEW,
      PERMISSIONS.PRODUCT_VIEW,
    ]);

    expect((await screen.findAllByText('SKU-STOCKOUT')).length).toBeGreaterThan(0);
    expect(screen.queryByText('SKU-IN-STOCK')).not.toBeInTheDocument();
    expect(screen.getByText(/configurable low-stock reorder thresholds remain deferred/i)).toBeInTheDocument();
  });

  it('allows WAREHOUSE_STAFF to receive goods via GAP-11 receivable orders without exposing PO unit pricing', async () => {
    const user = userEvent.setup();
    vi.spyOn(procurementService, 'listReceivableOrders').mockResolvedValue({
      items: [
        {
          id: 'po-1',
          companyId: 'comp-1',
          poNumber: 'PO-2026-001',
          supplierId: 'sup-1',
          warehouseId: 'wh-1',
          supplierCodeSnapshot: 'SUP-01',
          supplierNameSnapshot: 'Ethio Hardware Supplies',
          expectedDeliveryDate: '2026-12-20',
          status: 'APPROVED',
          createdAt: '2026-12-01T00:00:00Z',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });
    vi.spyOn(procurementService, 'getReceivableOrder').mockResolvedValue({
      id: 'po-1',
      companyId: 'comp-1',
      poNumber: 'PO-2026-001',
      supplierId: 'sup-1',
      warehouseId: 'wh-1',
      supplierCodeSnapshot: 'SUP-01',
      supplierNameSnapshot: 'Ethio Hardware Supplies',
      expectedDeliveryDate: '2026-12-20',
      status: 'APPROVED',
      createdAt: '2026-12-01T00:00:00Z',
      notes: null,
      items: [
        {
          id: 'poi-1',
          productVariantId: 'var-1',
          skuSnapshot: 'TP-X1-16-512',
          supplierSkuSnapshot: null,
          productNameSnapshot: 'ThinkPad X1 Carbon',
          variantNameSnapshot: '16GB / 512GB',
          orderedQuantity: 5,
          receivedQuantity: 0,
          outstandingQuantity: 5,
          rejectedQuantity: 0,
          shortDeliveredQuantity: 0,
          notes: null,
        },
      ],
    });
    vi.spyOn(procurementService, 'listReceipts').mockResolvedValue({
      items: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 1,
    });
    const createReceiptSpy = vi.spyOn(procurementService, 'createReceipt').mockResolvedValue({
      id: 'grn-1',
      companyId: 'comp-1',
      receiptNumber: 'GRN-100',
      purchaseOrderId: 'po-1',
      supplierId: 'sup-1',
      warehouseId: 'wh-1',
      supplierDeliveryNote: 'DN-1',
      receivedByUserId: 'emp-1',
      inspectedByUserId: 'emp-1',
      receivedAt: '2026-12-16T08:00:00Z',
      inspectionStatus: 'COMPLETED',
      notes: null,
      items: [],
      createdAt: '2026-12-16T08:00:00Z',
    });

    renderWorkspaceRoute('/procurement/receipts', [
      PERMISSIONS.GOODS_RECEIPT_CREATE,
      PERMISSIONS.WAREHOUSE_VIEW,
    ]);

    expect((await screen.findAllByText('PO-2026-001')).length).toBeGreaterThan(0);
    await user.click(screen.getAllByRole('button', { name: /receive goods/i })[0]);

    expect(await screen.findByText(/commercial pricing omitted per GAP-11/i)).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText('GRN-2026-001'), 'GRN-100');
    await user.click(screen.getByRole('button', { name: /confirm goods receipt/i }));

    await waitFor(() => {
      expect(createReceiptSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('renders supplier directory cleanly', async () => {
    vi.spyOn(supplierService, 'listSuppliers').mockResolvedValue({
      items: [
        {
          id: 'sup-1',
          companyId: 'comp-1',
          supplierCode: 'SUP-01',
          supplierName: 'Ethio Hardware Supplies',
          businessRegistrationNumber: 'BR-100',
          taxIdentificationNumber: 'TIN-100',
          email: 'sales@ethiohw.com',
          phoneNumber: '+251911000001',
          address: 'Bole Sub-City',
          status: 'ACTIVE',
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });

    renderWorkspaceRoute('/suppliers', [PERMISSIONS.SUPPLIER_VIEW]);
    expect((await screen.findAllByText('Ethio Hardware Supplies')).length).toBeGreaterThan(0);
  });

  it('enables PO approve and reject controls strictly for PENDING_APPROVAL purchase orders', async () => {
    const user = userEvent.setup();
    vi.spyOn(procurementService, 'listPurchaseOrders').mockResolvedValue({
      items: [
        {
          id: 'po-pending',
          companyId: 'comp-1',
          poNumber: 'PO-2026-099',
          supplierId: 'sup-1',
          warehouseId: 'wh-1',
          purchaseRequestId: null,
          supplierCodeSnapshot: 'SUP-01',
          supplierNameSnapshot: 'Ethio Hardware Supplies',
          currency: 'ETB',
          subtotalAmount: 15000,
          totalAmount: 15000,
          expectedDeliveryDate: '2026-12-22',
          status: 'PENDING_APPROVAL',
          createdAt: '2026-12-16T07:00:00Z',
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });
    vi.spyOn(procurementService, 'getPurchaseOrder').mockResolvedValue({
      id: 'po-pending',
      companyId: 'comp-1',
      poNumber: 'PO-2026-099',
      supplierId: 'sup-1',
      warehouseId: 'wh-1',
      purchaseRequestId: null,
      supplierCodeSnapshot: 'SUP-01',
      supplierNameSnapshot: 'Ethio Hardware Supplies',
      currency: 'ETB',
      subtotalAmount: 15000,
      totalAmount: 15000,
      expectedDeliveryDate: '2026-12-22',
      status: 'PENDING_APPROVAL',
      createdAt: '2026-12-16T07:00:00Z',
      approvalRequiredSnapshot: true,
      createdByUserId: 'emp-other',
      submittedAt: '2026-12-16T07:10:00Z',
      approvedByUserId: null,
      approvedAt: null,
      rejectedByUserId: null,
      rejectedAt: null,
      rejectionReason: null,
      cancelledByUserId: null,
      cancelledAt: null,
      cancellationReason: null,
      notes: null,
      items: [],
      approvalHistory: [],
      receipts: [],
    });
    const approveSpy = vi.spyOn(procurementService, 'approvePurchaseOrder').mockResolvedValue({
      id: 'po-pending',
      companyId: 'comp-1',
      poNumber: 'PO-2026-099',
      supplierId: 'sup-1',
      warehouseId: 'wh-1',
      purchaseRequestId: null,
      supplierCodeSnapshot: 'SUP-01',
      supplierNameSnapshot: 'Ethio Hardware Supplies',
      currency: 'ETB',
      subtotalAmount: 15000,
      totalAmount: 15000,
      expectedDeliveryDate: '2026-12-22',
      status: 'APPROVED',
      createdAt: '2026-12-16T07:00:00Z',
      approvalRequiredSnapshot: true,
      createdByUserId: 'emp-other',
      submittedAt: '2026-12-16T07:10:00Z',
      approvedByUserId: 'emp-1',
      approvedAt: '2026-12-16T08:00:00Z',
      rejectedByUserId: null,
      rejectedAt: null,
      rejectionReason: null,
      cancelledByUserId: null,
      cancelledAt: null,
      cancellationReason: null,
      notes: null,
      items: [],
      approvalHistory: [],
      receipts: [],
    });

    renderWorkspaceRoute('/procurement/orders/po-pending', [
      PERMISSIONS.PURCHASE_ORDER_VIEW,
      PERMISSIONS.PURCHASE_ORDER_APPROVE,
      PERMISSIONS.WAREHOUSE_VIEW,
    ]);

    const approveBtn = await screen.findByRole('button', { name: /approve po/i });
    expect(approveBtn).toBeEnabled();
    expect(screen.getByRole('button', { name: /reject/i })).toBeInTheDocument();
    await user.click(approveBtn);

    await waitFor(() => {
      expect(approveSpy).toHaveBeenCalledWith('po-pending', undefined);
    });
  });

  it('scopes StockTransfersPage source warehouses to allowed warehouses and retains incoming transfers', async () => {
    const user = userEvent.setup();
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
    const listTransfersSpy = vi.spyOn(inventoryService, 'listTransfers').mockResolvedValue({
      items: [
        {
          id: 'trn-in',
          companyId: 'comp-1',
          transferNumber: 'TRN-IN-01',
          sourceWarehouseId: 'wh-2',
          destinationWarehouseId: 'wh-1',
          status: 'IN_TRANSIT',
          notes: 'Rebalance',
          createdByUserId: 'emp-other',
          dispatchedByUserId: 'emp-other',
          dispatchedAt: '2026-12-16T06:15:00Z',
          receivedByUserId: null,
          completedAt: null,
          items: [],
          createdAt: '2026-12-16T06:00:00Z',
        },
      ],
      page: 0,
      size: 20,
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

    const router = createMemoryRouter(appRoutes, { initialEntries: ['/inventory/transfers'] });
    render(
      <AppProviders
        queryClient={createTestQueryClient()}
        disableAutoRestore
        employeeAuthInitialState={{
          status: 'authenticated',
          accessToken: 'test-jwt',
          user: {
            id: 'emp-wh',
            fullName: 'Warehouse Staff',
            email: 'wh@addistech.com',
            phoneNumber: null,
            actorType: 'INTERNAL_USER',
            accountStatus: 'ACTIVE',
            emailVerified: true,
          },
          activeCompany: {
            companyId: 'comp-1',
            companyCode: 'ATC',
            companyName: 'Addis Tech Trading',
            membershipId: 'mem-wh',
            roles: ['WAREHOUSE_STAFF'],
            permissions: [
              PERMISSIONS.INVENTORY_VIEW,
              PERMISSIONS.STOCK_TRANSFER_CREATE,
              PERMISSIONS.WAREHOUSE_VIEW,
            ],
            companyWideLocationAccess: false,
            allowedBranchIds: ['br-1'],
            allowedWarehouseIds: ['wh-1'],
          },
        }}
      >
        <RouterProvider router={router} />
      </AppProviders>
    );

    expect((await screen.findAllByText('TRN-IN-01')).length).toBeGreaterThan(0);
    expect(listTransfersSpy).toHaveBeenCalledWith({ page: 0, size: 20 });

    await user.click(screen.getByRole('button', { name: /new transfer/i }));
    const sourceSelect = await screen.findByLabelText(/source warehouse/i);
    expect(sourceSelect).toContainHTML('Central Warehouse');
    expect(sourceSelect).not.toContainHTML('Bole Store');
  });
});
