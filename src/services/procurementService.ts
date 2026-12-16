import type { ApiResponse, PagedResponse } from '../types/api';
import type {
  CreateGoodsReceiptCommand,
  CreatePurchaseOrderCommand,
  CreatePurchaseRequestCommand,
  GoodsReceiptView,
  PurchaseOrderDetailView,
  PurchaseOrderView,
  PurchaseRequestDetailView,
  PurchaseRequestView,
  ReceivablePurchaseOrderDetailView,
  ReceivablePurchaseOrderView,
} from '../types/procurement';
import { apiClient } from './apiClient';
import { idempotencyHeaders } from './idempotency';

function requireData<T>(response: { data: ApiResponse<T> }, label: string): T {
  if (response.data.data === null || response.data.data === undefined) {
    throw new Error(`Missing ${label} response payload`);
  }
  return response.data.data;
}

export const procurementService = {
  async listPurchaseOrders(params?: {
    supplierId?: string;
    warehouseId?: string;
    status?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<PurchaseOrderView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<PurchaseOrderView>>>(
      '/purchase-orders',
      { params }
    );
    return requireData(res, 'purchase orders');
  },

  async getPurchaseOrder(purchaseOrderId: string): Promise<PurchaseOrderDetailView> {
    const res = await apiClient.get<ApiResponse<PurchaseOrderDetailView>>(
      `/purchase-orders/${purchaseOrderId}`
    );
    return requireData(res, 'purchase order detail');
  },

  async createPurchaseOrder(command: CreatePurchaseOrderCommand): Promise<PurchaseOrderDetailView> {
    const res = await apiClient.post<ApiResponse<PurchaseOrderDetailView>>(
      '/purchase-orders',
      command,
      { headers: idempotencyHeaders('po-create') }
    );
    return requireData(res, 'created purchase order');
  },

  async submitPurchaseOrder(purchaseOrderId: string, notes?: string): Promise<PurchaseOrderDetailView> {
    const res = await apiClient.post<ApiResponse<PurchaseOrderDetailView>>(
      `/purchase-orders/${purchaseOrderId}/submit`,
      { notes },
      { headers: idempotencyHeaders(`po-sub-${purchaseOrderId}`) }
    );
    return requireData(res, 'submitted purchase order');
  },

  async approvePurchaseOrder(
    purchaseOrderId: string,
    notes?: string
  ): Promise<PurchaseOrderDetailView> {
    const res = await apiClient.post<ApiResponse<PurchaseOrderDetailView>>(
      `/purchase-orders/${purchaseOrderId}/approve`,
      { notes },
      { headers: idempotencyHeaders(`po-app-${purchaseOrderId}`) }
    );
    return requireData(res, 'approved purchase order');
  },

  async rejectPurchaseOrder(
    purchaseOrderId: string,
    reason: string
  ): Promise<PurchaseOrderDetailView> {
    const res = await apiClient.post<ApiResponse<PurchaseOrderDetailView>>(
      `/purchase-orders/${purchaseOrderId}/reject`,
      { reason },
      { headers: idempotencyHeaders(`po-rej-${purchaseOrderId}`) }
    );
    return requireData(res, 'rejected purchase order');
  },

  async cancelPurchaseOrder(purchaseOrderId: string, notes?: string): Promise<PurchaseOrderDetailView> {
    const res = await apiClient.post<ApiResponse<PurchaseOrderDetailView>>(
      `/purchase-orders/${purchaseOrderId}/cancel`,
      { notes },
      { headers: idempotencyHeaders(`po-can-${purchaseOrderId}`) }
    );
    return requireData(res, 'cancelled purchase order');
  },

  async listPurchaseRequests(params?: {
    warehouseId?: string;
    status?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<PurchaseRequestView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<PurchaseRequestView>>>(
      '/purchase-requests',
      { params }
    );
    return requireData(res, 'purchase requests');
  },

  async createPurchaseRequest(
    command: CreatePurchaseRequestCommand
  ): Promise<PurchaseRequestDetailView> {
    const res = await apiClient.post<ApiResponse<PurchaseRequestDetailView>>(
      '/purchase-requests',
      command,
      { headers: idempotencyHeaders('pr-create') }
    );
    return requireData(res, 'created purchase request');
  },

  async listReceipts(params?: {
    purchaseOrderId?: string;
    supplierId?: string;
    warehouseId?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<GoodsReceiptView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<GoodsReceiptView>>>(
      '/goods-receipts',
      { params }
    );
    return requireData(res, 'goods receipts');
  },

  async listReceivableOrders(params?: {
    supplierId?: string;
    warehouseId?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<ReceivablePurchaseOrderView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<ReceivablePurchaseOrderView>>>(
      '/goods-receipts/receivable-orders',
      { params }
    );
    return requireData(res, 'receivable purchase orders');
  },

  async getReceivableOrder(purchaseOrderId: string): Promise<ReceivablePurchaseOrderDetailView> {
    const res = await apiClient.get<ApiResponse<ReceivablePurchaseOrderDetailView>>(
      `/goods-receipts/receivable-orders/${purchaseOrderId}`
    );
    return requireData(res, 'receivable purchase order detail');
  },

  async createReceipt(command: CreateGoodsReceiptCommand): Promise<GoodsReceiptView> {
    const res = await apiClient.post<ApiResponse<GoodsReceiptView>>(
      '/goods-receipts',
      command,
      { headers: idempotencyHeaders(`grn-${command.purchaseOrderId}`) }
    );
    return requireData(res, 'created goods receipt');
  },
};

