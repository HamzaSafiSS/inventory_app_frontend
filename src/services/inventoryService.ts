import type { ApiResponse, PagedResponse } from '../types/api';
import type {
  AvailabilityView,
  CompleteStockCountCommand,
  CostLayerView,
  CostTransactionView,
  CreateAdjustmentCommand,
  CreateStockCountCommand,
  CreateTransferCommand,
  InventoryBalanceView,
  InventoryBatchView,
  InventorySerialItemView,
  MovementView,
  ReceiveTransferCommand,
  ReservationView,
  StockAdjustmentView,
  StockCountView,
  StockTransferView,
} from '../types/inventory';
import { apiClient } from './apiClient';
import { idempotencyHeaders } from './idempotency';

function requireData<T>(response: { data: ApiResponse<T> }, label: string): T {
  if (response.data.data === null || response.data.data === undefined) {
    throw new Error(`Missing ${label} response payload`);
  }
  return response.data.data;
}

export const inventoryService = {
  async listBalances(params?: {
    warehouseId?: string;
    productVariantId?: string;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PagedResponse<InventoryBalanceView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<InventoryBalanceView>>>(
      '/inventory/balances',
      { params }
    );
    return requireData(res, 'inventory balances');
  },

  async getAvailability(warehouseId: string, productVariantId: string): Promise<AvailabilityView> {
    const res = await apiClient.get<ApiResponse<AvailabilityView>>('/inventory/availability', {
      params: { warehouseId, productVariantId },
    });
    return requireData(res, 'stock availability');
  },

  async listBatches(params?: {
    warehouseId?: string;
    productVariantId?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<InventoryBatchView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<InventoryBatchView>>>(
      '/inventory/batches',
      { params }
    );
    return requireData(res, 'inventory batches');
  },

  async listSerials(params?: {
    warehouseId?: string;
    productVariantId?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<InventorySerialItemView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<InventorySerialItemView>>>(
      '/inventory/serials',
      { params }
    );
    return requireData(res, 'inventory serials');
  },

  async listMovements(params?: {
    warehouseId?: string;
    productVariantId?: string;
    movementType?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<MovementView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<MovementView>>>(
      '/inventory/movements',
      { params }
    );
    return requireData(res, 'inventory movements');
  },

  async listReservations(params?: {
    warehouseId?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<ReservationView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<ReservationView>>>(
      '/inventory/reservations',
      { params }
    );
    return requireData(res, 'stock reservations');
  },

  async releaseReservation(reservationId: string, reason?: string): Promise<ReservationView> {
    const res = await apiClient.post<ApiResponse<ReservationView>>(
      `/inventory/reservations/${reservationId}/release`,
      { reason },
      { headers: idempotencyHeaders(`rel-${reservationId}`) }
    );
    return requireData(res, 'released reservation');
  },

  async expireStaleReservations(): Promise<number> {
    const res = await apiClient.post<ApiResponse<{ expiredCount: number }>>(
      '/inventory/reservations/expire-stale',
      {}
    );
    return res.data.data?.expiredCount ?? 0;
  },

  async listAdjustments(params?: {
    warehouseId?: string;
    productVariantId?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<StockAdjustmentView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<StockAdjustmentView>>>(
      '/inventory/adjustments',
      { params }
    );
    return requireData(res, 'stock adjustments');
  },

  async createAdjustment(command: CreateAdjustmentCommand): Promise<StockAdjustmentView> {
    const res = await apiClient.post<ApiResponse<StockAdjustmentView>>(
      '/inventory/adjustments',
      command,
      { headers: idempotencyHeaders('adj') }
    );
    return requireData(res, 'created stock adjustment');
  },

  async listStockCounts(params?: {
    warehouseId?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<StockCountView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<StockCountView>>>(
      '/inventory/counts',
      { params }
    );
    return requireData(res, 'stock counts');
  },

  async getStockCount(stockCountId: string): Promise<StockCountView> {
    const res = await apiClient.get<ApiResponse<StockCountView>>(`/inventory/counts/${stockCountId}`);
    return requireData(res, 'stock count detail');
  },

  async createStockCount(command: CreateStockCountCommand): Promise<StockCountView> {
    const res = await apiClient.post<ApiResponse<StockCountView>>('/inventory/counts', command);
    return requireData(res, 'created stock count');
  },

  async completeStockCount(
    stockCountId: string,
    command: CompleteStockCountCommand
  ): Promise<StockCountView> {
    const res = await apiClient.post<ApiResponse<StockCountView>>(
      `/inventory/counts/${stockCountId}/complete`,
      command,
      { headers: idempotencyHeaders(`cnt-${stockCountId}`) }
    );
    return requireData(res, 'completed stock count');
  },

  async listTransfers(params?: {
    sourceWarehouseId?: string;
    destinationWarehouseId?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<StockTransferView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<StockTransferView>>>(
      '/stock-transfers',
      { params }
    );
    return requireData(res, 'stock transfers');
  },

  async getTransfer(transferId: string): Promise<StockTransferView> {
    const res = await apiClient.get<ApiResponse<StockTransferView>>(`/stock-transfers/${transferId}`);
    return requireData(res, 'stock transfer detail');
  },

  async createTransfer(command: CreateTransferCommand): Promise<StockTransferView> {
    const res = await apiClient.post<ApiResponse<StockTransferView>>(
      '/stock-transfers',
      command,
      { headers: idempotencyHeaders('xfer-create') }
    );
    return requireData(res, 'created transfer');
  },

  async dispatchTransfer(transferId: string): Promise<StockTransferView> {
    const res = await apiClient.post<ApiResponse<StockTransferView>>(
      `/stock-transfers/${transferId}/dispatch`,
      {},
      { headers: idempotencyHeaders(`xfer-disp-${transferId}`) }
    );
    return requireData(res, 'dispatched transfer');
  },

  async receiveTransfer(
    transferId: string,
    command: ReceiveTransferCommand
  ): Promise<StockTransferView> {
    const res = await apiClient.post<ApiResponse<StockTransferView>>(
      `/stock-transfers/${transferId}/receive`,
      command,
      { headers: idempotencyHeaders(`xfer-rcv-${transferId}`) }
    );
    return requireData(res, 'received transfer');
  },

  async listCostLayers(params?: {
    warehouseId?: string;
    productVariantId?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<CostLayerView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<CostLayerView>>>(
      '/costing/layers',
      { params }
    );
    return requireData(res, 'FIFO cost layers');
  },

  async listCostTransactions(params?: {
    warehouseId?: string;
    productVariantId?: string;
    costLayerId?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<CostTransactionView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<CostTransactionView>>>(
      '/costing/transactions',
      { params }
    );
    return requireData(res, 'cost transactions');
  },
};

