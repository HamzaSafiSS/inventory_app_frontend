import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '../../app/providers';
import { PERMISSIONS } from '../../config/permissions';
import { appRoutes } from '../../routes/router';
import { authSessionStore } from '../../services/authSessionStore';
import { catalogService } from '../../services/catalogService';
import { deliveryService } from '../../services/deliveryService';
import { fulfillmentService } from '../../services/fulfillmentService';
import * as healthService from '../../services/healthService';
import { notificationService } from '../../services/notificationService';
import { organizationService } from '../../services/organizationService';
import { returnsService } from '../../services/returnsService';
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
}

describe('Phase 15.4 Fulfillment, Delivery, Returns, and Notifications', () => {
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

  it('enforces dispatch-time stock deduction notice and triggers dispatch confirmation on Fulfillment detail', async () => {
    const user = userEvent.setup();
    vi.spyOn(fulfillmentService, 'getFulfillment').mockResolvedValue({
      fulfillment: {
        id: 'ful-1',
        companyId: 'comp-1',
        fulfillmentNumber: 'FUL-2026-01',
        salesOrderId: 'ord-1',
        orderNumber: 'SO-2026-01',
        warehouseId: 'wh-1',
        warehouseCode: 'WH-01',
        warehouseName: 'Central Warehouse',
        reservationId: 'res-1',
        status: 'READY_FOR_DISPATCH',
        assignedToUserId: null,
        createdByUserId: 'emp-1',
        readyForDispatchByUserId: 'emp-1',
        readyForDispatchAt: '2026-12-16T07:00:00Z',
        dispatchedAt: null,
        completedAt: null,
        failureReason: null,
        notes: null,
        createdAt: '2026-12-16T06:00:00Z',
        updatedAt: '2026-12-16T07:00:00Z',
      },
      pickingTask: {
        id: 'pick-1',
        fulfillmentId: 'ful-1',
        assignedToUserId: null,
        pickingStatus: 'COMPLETED',
        startedByUserId: 'emp-1',
        startedAt: '2026-12-16T06:10:00Z',
        completedByUserId: 'emp-1',
        completedAt: '2026-12-16T06:30:00Z',
        verifiedByUserId: null,
        verifiedAt: null,
        notes: null,
        items: [
          {
            id: 'pi-1',
            pickingTaskId: 'pick-1',
            orderItemId: 'soi-1',
            productVariantId: 'var-1',
            skuSnapshot: 'SKU-PICK-1',
            binLocation: 'A1-01',
            requestedQuantity: 3,
            pickedQuantity: 3,
            packedQuantity: 3,
            shortageQuantity: 0,
            dispatchedQuantity: 0,
            pickingStatus: 'COMPLETED',
            pickedBatchId: null,
            pickedBatchNumber: null,
            pickedSerials: null,
            discrepancyReason: null,
            inventoryMovementId: null,
          },
        ],
      },
      packingRecords: [],
      dispatchRecord: null,
      statusHistory: [],
    });
    const dispatchSpy = vi.spyOn(fulfillmentService, 'dispatchFulfillment').mockResolvedValue({
      fulfillment: {
        id: 'ful-1',
        companyId: 'comp-1',
        fulfillmentNumber: 'FUL-2026-01',
        salesOrderId: 'ord-1',
        orderNumber: 'SO-2026-01',
        warehouseId: 'wh-1',
        warehouseCode: 'WH-01',
        warehouseName: 'Central Warehouse',
        reservationId: 'res-1',
        status: 'DISPATCHED',
        assignedToUserId: null,
        createdByUserId: 'emp-1',
        readyForDispatchByUserId: 'emp-1',
        readyForDispatchAt: '2026-12-16T07:00:00Z',
        dispatchedAt: '2026-12-16T08:00:00Z',
        completedAt: null,
        failureReason: null,
        notes: null,
        createdAt: '2026-12-16T06:00:00Z',
        updatedAt: '2026-12-16T08:00:00Z',
      },
      pickingTask: null,
      packingRecords: [],
      dispatchRecord: null,
      statusHistory: [],
    });

    renderWorkspaceRoute('/fulfillments/ful-1', [PERMISSIONS.FULFILLMENT_MANAGE]);

    expect(await screen.findByText(/stock stays reserved until dispatch/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /dispatch now/i }));
    expect(
      await screen.findByText(/deducts on-hand warehouse quantities and consumes fifo cost layers/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /dispatch fulfillment/i }));
    await waitFor(() => {
      expect(dispatchSpy).toHaveBeenCalledWith('ful-1', {
        dispatchNumber: undefined,
        carrierReference: undefined,
        notes: undefined,
      });
    });
  });

  it('shows non-auto-cancel warning on failed delivery and supports URL/ref POD modal (GAP-10)', async () => {
    const user = userEvent.setup();
    vi.spyOn(deliveryService, 'getDelivery').mockResolvedValue({
      delivery: {
        id: 'del-1',
        companyId: 'comp-1',
        deliveryNumber: 'DLV-2026-01',
        trackingNumber: 'TRK-882',
        salesOrderId: 'ord-1',
        orderNumber: 'SO-2026-01',
        fulfillmentId: 'ful-1',
        fulfillmentNumber: 'FUL-2026-01',
        warehouseId: 'wh-1',
        customerId: 'cust-1',
        customerNameSnapshot: 'Awash Retail PLC',
        customerPhoneSnapshot: '+251911223344',
        deliveryAddressSnapshot: 'Bole Medhanialem',
        deliveryStatus: 'FAILED',
        assignedPersonnelMembershipId: 'mem-driver-1',
        scheduledAt: null,
        startedAt: '2026-12-16T07:00:00Z',
        deliveredAt: null,
        failedAt: '2026-12-16T08:00:00Z',
        failureReason: 'Store closed',
        notes: null,
        createdByUserId: 'emp-1',
        createdAt: '2026-12-16T06:00:00Z',
        updatedAt: '2026-12-16T08:00:00Z',
      },
      assignments: [],
      attempts: [],
      proofOfDelivery: null,
      statusHistory: [],
    });

    renderWorkspaceRoute('/deliveries/del-1', [
      PERMISSIONS.DELIVERY_VIEW,
      PERMISSIONS.DELIVERY_ASSIGNED_UPDATE,
    ]);

    expect(
      await screen.findByText(/a failed delivery preserves the original sales order/i)
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm pod/i }));
    expect(await screen.findByText(/evidence references use url\/reference strings/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    await user.click(screen.getByRole('button', { name: /record attempt/i }));
    const attemptStatusSelect = await screen.findByLabelText(/attempt status/i);
    expect(attemptStatusSelect).toHaveValue('CUSTOMER_UNAVAILABLE');
    expect(screen.queryByRole('option', { name: 'ATTEMPTED' })).not.toBeInTheDocument();
  });

  it('validates 4-bucket return inspection totals before submitting internal return inspection', async () => {
    const user = userEvent.setup();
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
          skuSnapshot: 'SKU-RET-1',
          productNameSnapshot: 'Router',
          variantNameSnapshot: 'WiFi 6',
          requestedQuantity: 4,
          approvedQuantity: 4,
          receivedQuantity: 0,
          restockedQuantity: 0,
          damagedQuantity: 0,
          quarantinedQuantity: 0,
          rejectedQuantity: 0,
          returnCondition: null,
          originalUnitCost: null,
          originalCostLayerId: null,
          currency: 'ETB',
          inspections: [],
        },
      ],
    });
    const inspectSpy = vi.spyOn(returnsService, 'inspectReturn').mockResolvedValue({
      returnRequest: {
        id: 'ret-1',
        companyId: 'comp-1',
        returnNumber: 'RET-2026-01',
        salesOrderId: 'ord-1',
        orderNumberSnapshot: 'SO-2026-01',
        customerId: 'cust-1',
        customerNameSnapshot: 'Awash Retail PLC',
        returnReason: 'Damaged outer carton',
        returnStatus: 'INSPECTED',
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
        updatedAt: '2026-12-16T08:00:00Z',
      },
      items: [],
    });

    renderWorkspaceRoute('/returns/ret-1', [PERMISSIONS.REFUND_VIEW, PERMISSIONS.REFUND_CREATE]);

    await user.click(await screen.findByRole('button', { name: /inspect & disposition/i }));
    const restockedInput = await screen.findByLabelText('Restocked');
    await user.clear(restockedInput);
    await user.type(restockedInput, '2');

    // Bucket mismatch: 2 + 0 + 0 + 0 !== 4
    expect(await screen.findByText(/bucket total \(2\) for sku-ret-1 must equal received quantity \(4\)/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save inspection/i })).toBeDisabled();

    // Balance with 2 damaged
    const damagedInput = screen.getByLabelText('Damaged');
    await user.clear(damagedInput);
    await user.type(damagedInput, '2');

    const dispositionSelect = screen.getByLabelText(/primary disposition/i);
    expect(screen.getByRole('option', { name: /quarantine/i })).toHaveValue('QUARANTINED');
    expect(screen.getByRole('option', { name: /reject return/i })).toHaveValue('REJECTED');
    await user.selectOptions(dispositionSelect, 'QUARANTINED');
    await user.selectOptions(dispositionSelect, 'MIXED');

    const saveBtn = screen.getByRole('button', { name: /save inspection/i });
    expect(saveBtn).toBeEnabled();
    await user.click(saveBtn);

    await waitFor(() => {
      expect(inspectSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('locks mandatory notification preferences and exposes background job retry on AdminMonitoringPage', async () => {
    const user = userEvent.setup();
    vi.spyOn(notificationService, 'listMyNotifications').mockResolvedValue({
      items: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 1,
    });
    vi.spyOn(notificationService, 'getPreferences').mockResolvedValue({
      preferences: [
        {
          notificationType: 'STOCKOUT_ALERT',
          channel: 'IN_APP',
          enabled: true,
          mandatory: true,
        },
        {
          notificationType: 'DAILY_DIGEST',
          channel: 'EMAIL',
          enabled: true,
          mandatory: false,
        },
      ],
    });

    const prefsView = renderWorkspaceRoute('/notifications/preferences', [PERMISSIONS.NOTIFICATION_VIEW]);
    const mandatorySwitch = await prefsView.findByRole('switch', {
      name: /toggle stockout_alert on in_app/i,
    });
    expect(mandatorySwitch).toBeDisabled();
    prefsView.unmount();

    vi.spyOn(notificationService, 'getBackgroundJobSummary').mockResolvedValue({
      companyId: 'comp-1',
      pendingJobs: 1,
      scheduledJobs: 0,
      processingJobs: 0,
      retryPendingJobs: 0,
      completedJobs: 12,
      failedJobs: 1,
      cancelledJobs: 0,
      totalJobRetries: 1,
      oldestPendingJobAt: null,
      oldestPendingJobAgeSeconds: 0,
      longRunningProcessingJobs: 0,
      pendingOutboxEvents: 0,
      processingOutboxEvents: 0,
      processedOutboxEvents: 20,
      failedOutboxEvents: 0,
      stuckProcessingOutboxEvents: 0,
      oldestPendingOutboxAt: null,
      outboxDelaySeconds: 0,
      schedulingEnabled: true,
      outboxWorkerEnabled: true,
      jobWorkerEnabled: true,
      outboxWorkerId: 'w1',
      jobWorkerId: 'w2',
    });
    vi.spyOn(notificationService, 'listBackgroundJobs').mockResolvedValue({
      items: [
        {
          id: 'job-1',
          companyId: 'comp-1',
          jobType: 'RESERVATION_EXPIRY',
          status: 'FAILED',
          priority: 1,
          scheduledAt: null,
          attemptCount: 2,
          maxAttempts: 3,
          lastError: 'Transient lock timeout',
          idempotencyKey: null,
          createdAt: '2026-12-16T06:00:00Z',
          startedAt: '2026-12-16T06:00:01Z',
          completedAt: null,
        },
        {
          id: 'job-2',
          companyId: 'comp-1',
          jobType: 'NOTIFICATION_DISPATCH',
          status: 'CANCELLED',
          priority: 1,
          scheduledAt: null,
          attemptCount: 0,
          maxAttempts: 3,
          lastError: null,
          idempotencyKey: null,
          createdAt: '2026-12-16T06:05:00Z',
          startedAt: null,
          completedAt: '2026-12-16T06:06:00Z',
        },
      ],
      page: 0,
      size: 25,
      totalElements: 2,
      totalPages: 1,
    });
    vi.spyOn(notificationService, 'listOutboxEvents').mockResolvedValue({
      items: [],
      page: 0,
      size: 25,
      totalElements: 0,
      totalPages: 1,
    });
    const retrySpy = vi.spyOn(notificationService, 'retryBackgroundJob').mockResolvedValue({
      job: {
        id: 'job-1',
        companyId: 'comp-1',
        jobType: 'RESERVATION_EXPIRY',
        status: 'RETRY_PENDING',
        priority: 1,
        scheduledAt: null,
        attemptCount: 2,
        maxAttempts: 3,
        lastError: null,
        idempotencyKey: null,
        createdAt: '2026-12-16T06:00:00Z',
        startedAt: null,
        completedAt: null,
      },
      executions: [],
    });

    renderWorkspaceRoute('/admin/monitoring', [
      PERMISSIONS.BACKGROUND_JOB_VIEW,
      PERMISSIONS.BACKGROUND_JOB_MANAGE,
    ]);

    expect((await screen.findAllByText('RESERVATION_EXPIRY')).length).toBeGreaterThan(0);
    // CANCELLED jobs must not expose Retry (only the 1 FAILED job renders desktop + mobile Retry buttons)
    expect(screen.getAllByRole('button', { name: /^retry$/i })).toHaveLength(2);
    await user.click(screen.getAllByRole('button', { name: /^retry$/i })[0]);
    await user.click(await screen.findByRole('button', { name: /queue retry/i }));

    await waitFor(() => {
      expect(retrySpy).toHaveBeenCalledWith('job-1', undefined);
    });

    await user.click(screen.getByRole('tab', { name: /notification templates \(gap-09\)/i }));
    expect(
      await screen.findByText(/notification template management deferred \(gap-09\)/i)
    ).toBeInTheDocument();
  });

  it('validates and submits batch, expiry, and serial tracking fields during tracked return inspection', async () => {
    const user = userEvent.setup();
    const baseDetail = {
      returnRequest: {
        id: 'ret-tracked-1',
        companyId: 'comp-1',
        returnNumber: 'RET-TRK-001',
        salesOrderId: 'so-1',
        orderNumberSnapshot: 'SO-001',
        customerId: 'cust-1',
        customerNameSnapshot: 'Acme Buyer',
        returnReason: 'Defective batch sample',
        returnStatus: 'APPROVED',
        currency: 'ETB',
        requestedAt: '2026-06-01T10:00:00Z',
        requestedBy: 'user-1',
        approvedByUserId: 'user-1',
        approvedAt: '2026-06-01T10:05:00Z',
        rejectedByUserId: null,
        rejectedAt: null,
        rejectionReason: null,
        completedAt: null,
        notes: null,
        createdAt: '2026-06-01T10:00:00Z',
        updatedAt: '2026-06-01T10:05:00Z',
      },
      items: [
        {
          id: 'ret-item-1',
          salesOrderItemId: 'so-item-1',
          productVariantId: 'var-tracked-1',
          receivingWarehouseId: 'wh-1',
          skuSnapshot: 'SKU-TRK-1',
          productNameSnapshot: 'Tracked Product',
          variantNameSnapshot: 'Tracked Variant',
          requestedQuantity: 2,
          approvedQuantity: 2,
          receivedQuantity: 0,
          restockedQuantity: 0,
          damagedQuantity: 0,
          quarantinedQuantity: 0,
          rejectedQuantity: 0,
          returnCondition: 'OTHER',
          originalUnitCost: 120,
          originalCostLayerId: null,
          currency: 'ETB',
          inspections: [],
        },
      ],
    };

    vi.spyOn(returnsService, 'getReturn').mockResolvedValue(baseDetail);
    vi.spyOn(catalogService, 'getVariant').mockResolvedValue({
      id: 'var-tracked-1',
      companyId: 'comp-1',
      productId: 'prod-1',
      productName: 'Tracked Product',
      sku: 'SKU-TRK-1',
      variantName: 'Tracked Variant',
      barcode: null,
      sellingPrice: 300,
      currency: 'ETB',
      unitOfMeasureId: 'uom-1',
      unitSymbol: 'EA',
      status: 'ACTIVE',
      trackingConfiguration: {
        id: 'tc-1',
        companyId: 'comp-1',
        productVariantId: 'var-tracked-1',
        quantityTrackingEnabled: true,
        serialTrackingEnabled: true,
        batchTrackingEnabled: true,
        expiryTrackingEnabled: true,
        updatedAt: '2026-06-01T09:00:00Z',
      },
      attributes: [],
      createdAt: '2026-06-01T09:00:00Z',
      updatedAt: '2026-06-01T09:00:00Z',
    });

    const inspectSpy = vi
      .spyOn(returnsService, 'inspectReturn')
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 422,
          data: {
            message: 'Batch expiry does not match existing batch.',
            errors: [{ code: 'BATCH_EXPIRY_MISMATCH', message: 'Batch expiry does not match existing batch.' }],
          },
        },
      })
      .mockResolvedValueOnce({
        ...baseDetail,
        returnRequest: { ...baseDetail.returnRequest, returnStatus: 'INSPECTED' },
      });

    renderWorkspaceRoute('/returns/ret-tracked-1', [
      PERMISSIONS.REFUND_VIEW,
      PERMISSIONS.REFUND_CREATE,
      PERMISSIONS.PRODUCT_VIEW,
    ]);

    await user.click(await screen.findByRole('button', { name: /inspect & disposition/i }));

    const batchInput = await screen.findByLabelText(/batch number/i);
    expect(await screen.findByText(/batch number is required for batch-tracked item SKU-TRK-1/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save inspection/i })).toBeDisabled();

    await user.type(batchInput, 'LOT-TR-1');
    await user.type(screen.getByLabelText(/expiry date/i), '2028-12-31');
    expect(await screen.findByText(/restocked serial count \(0\) must match restocked quantity \(2\)/i)).toBeInTheDocument();

    const restockSerials = screen.getByLabelText(/restocked serial numbers \(2\)/i);
    await user.type(restockSerials, 'SN-1, SN-1');
    expect(await screen.findByText(/duplicate serial numbers are not allowed for SKU-TRK-1/i)).toBeInTheDocument();

    await user.clear(restockSerials);
    const restockedInput = screen.getByLabelText('Restocked');
    const damagedInput = screen.getByLabelText('Damaged');
    await user.clear(restockedInput);
    await user.type(restockedInput, '1');
    await user.clear(damagedInput);
    await user.type(damagedInput, '1');
    await user.selectOptions(screen.getByLabelText(/primary disposition/i), 'MIXED');
    await user.type(screen.getByLabelText(/manufacture date/i), '2026-01-01');
    await user.type(screen.getByLabelText(/restocked serial numbers \(1\)/i), 'SN-1');
    await user.type(screen.getByLabelText(/damaged serial numbers \(1\)/i), 'SN-2');

    const saveButton = screen.getByRole('button', { name: /save inspection/i });
    expect(saveButton).toBeEnabled();

    // First submit displays backend validation error cleanly inside modal
    await user.click(saveButton);
    expect((await screen.findAllByText(/inspection failed/i)).length).toBeGreaterThanOrEqual(1);
    expect((await screen.findAllByText(/batch expiry does not match existing batch/i)).length).toBeGreaterThanOrEqual(1);

    // Second submit succeeds with complete tracking payload
    await user.click(saveButton);
    await waitFor(() => {
      expect(inspectSpy).toHaveBeenLastCalledWith('ret-tracked-1', {
        notes: undefined,
        items: [
          {
            returnItemId: 'ret-item-1',
            receivedQuantity: 2,
            restockedQuantity: 1,
            damagedQuantity: 1,
            quarantinedQuantity: 0,
            rejectedQuantity: 0,
            disposition: 'MIXED',
            inspectionNotes: undefined,
            batchNumber: 'LOT-TR-1',
            manufactureDate: '2026-01-01',
            expiryDate: '2028-12-31',
            restockedSerialNumbers: ['SN-1'],
            damagedSerialNumbers: ['SN-2'],
            quarantinedSerialNumbers: undefined,
          },
        ],
      });
    });
  });

  it('hides batch and serial tracking inputs for quantity-only return variants', async () => {
    const user = userEvent.setup();
    vi.spyOn(returnsService, 'getReturn').mockResolvedValue({
      returnRequest: {
        id: 'ret-qty-only',
        companyId: 'comp-1',
        returnNumber: 'RET-QTY-001',
        salesOrderId: 'so-2',
        orderNumberSnapshot: 'SO-002',
        customerId: 'cust-1',
        customerNameSnapshot: 'Acme Buyer',
        returnReason: 'Overordered',
        returnStatus: 'APPROVED',
        currency: 'ETB',
        requestedAt: '2026-06-01T10:00:00Z',
        requestedBy: 'user-1',
        approvedByUserId: 'user-1',
        approvedAt: '2026-06-01T10:05:00Z',
        rejectedByUserId: null,
        rejectedAt: null,
        rejectionReason: null,
        completedAt: null,
        notes: null,
        createdAt: '2026-06-01T10:00:00Z',
        updatedAt: '2026-06-01T10:05:00Z',
      },
      items: [
        {
          id: 'ret-item-qty',
          salesOrderItemId: 'so-item-qty',
          productVariantId: 'var-qty-only',
          receivingWarehouseId: 'wh-1',
          skuSnapshot: 'SKU-QTY-1',
          productNameSnapshot: 'Plain Product',
          variantNameSnapshot: 'Plain Variant',
          requestedQuantity: 2,
          approvedQuantity: 2,
          receivedQuantity: 0,
          restockedQuantity: 0,
          damagedQuantity: 0,
          quarantinedQuantity: 0,
          rejectedQuantity: 0,
          returnCondition: 'OTHER',
          originalUnitCost: null,
          originalCostLayerId: null,
          currency: 'ETB',
          inspections: [],
        },
      ],
    });
    vi.spyOn(catalogService, 'getVariant').mockResolvedValue({
      id: 'var-qty-only',
      companyId: 'comp-1',
      productId: 'prod-2',
      productName: 'Plain Product',
      sku: 'SKU-QTY-1',
      variantName: 'Plain Variant',
      barcode: null,
      sellingPrice: 100,
      currency: 'ETB',
      unitOfMeasureId: 'uom-1',
      unitSymbol: 'EA',
      status: 'ACTIVE',
      trackingConfiguration: {
        id: 'tc-2',
        companyId: 'comp-1',
        productVariantId: 'var-qty-only',
        quantityTrackingEnabled: true,
        serialTrackingEnabled: false,
        batchTrackingEnabled: false,
        expiryTrackingEnabled: false,
        updatedAt: '2026-06-01T09:00:00Z',
      },
      attributes: [],
      createdAt: '2026-06-01T09:00:00Z',
      updatedAt: '2026-06-01T09:00:00Z',
    });

    renderWorkspaceRoute('/returns/ret-qty-only', [
      PERMISSIONS.REFUND_VIEW,
      PERMISSIONS.REFUND_CREATE,
      PERMISSIONS.PRODUCT_VIEW,
    ]);

    await user.click(await screen.findByRole('button', { name: /inspect & disposition/i }));
    expect(await screen.findByLabelText('Restocked')).toBeInTheDocument();
    expect(screen.queryByLabelText(/batch number/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/expiry date/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/restocked serial numbers/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save inspection/i })).toBeEnabled();
  });
});
