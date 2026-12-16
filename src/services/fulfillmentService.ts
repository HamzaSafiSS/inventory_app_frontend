import type { ApiResponse, PagedResponse } from '../types/api';
import type { FulfillmentDetailView, FulfillmentView } from '../types/operations';
import { apiClient } from './apiClient';
import { idempotencyHeaders } from './idempotency';

function requireData<T>(response: { data: ApiResponse<T> }, label: string): T {
  if (response.data.data === null || response.data.data === undefined) {
    throw new Error(`Missing ${label} response payload`);
  }
  return response.data.data;
}

export const fulfillmentService = {
  async listFulfillments(params?: {
    salesOrderId?: string;
    warehouseId?: string;
    status?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<FulfillmentView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<FulfillmentView>>>('/fulfillments', {
      params,
    });
    return requireData(res, 'fulfillments');
  },

  async getFulfillment(fulfillmentId: string): Promise<FulfillmentDetailView> {
    const res = await apiClient.get<ApiResponse<FulfillmentDetailView>>(
      `/fulfillments/${fulfillmentId}`
    );
    return requireData(res, 'fulfillment detail');
  },

  async createFulfillment(command: {
    salesOrderId: string;
    warehouseId: string;
    fulfillmentNumber?: string;
    assignedToUserId?: string;
    notes?: string;
    items?: Array<{ orderItemId: string; quantity: number; binLocation?: string }>;
  }): Promise<FulfillmentDetailView> {
    const res = await apiClient.post<ApiResponse<FulfillmentDetailView>>('/fulfillments', command, {
      headers: idempotencyHeaders('ful-create'),
    });
    return requireData(res, 'created fulfillment');
  },

  async startPicking(
    fulfillmentId: string,
    payload?: { assignedToUserId?: string; notes?: string }
  ): Promise<FulfillmentDetailView> {
    const res = await apiClient.post<ApiResponse<FulfillmentDetailView>>(
      `/fulfillments/${fulfillmentId}/start-picking`,
      payload ?? {},
      { headers: idempotencyHeaders(`ful-pick-${fulfillmentId}`) }
    );
    return requireData(res, 'started picking');
  },

  async completePicking(
    fulfillmentId: string,
    payload: {
      notes?: string;
      items: Array<{
        pickingTaskItemId?: string;
        orderItemId?: string;
        pickedQuantity: number;
        shortageQuantity?: number;
        pickedBatchNumber?: string;
        pickedSerials?: string[];
        discrepancyReason?: string;
        binLocation?: string;
      }>;
    }
  ): Promise<FulfillmentDetailView> {
    const res = await apiClient.post<ApiResponse<FulfillmentDetailView>>(
      `/fulfillments/${fulfillmentId}/complete-picking`,
      payload,
      { headers: idempotencyHeaders(`ful-cmpl-${fulfillmentId}`) }
    );
    return requireData(res, 'completed picking');
  },

  async packFulfillment(
    fulfillmentId: string,
    payload: {
      packageReference?: string;
      packageDescription?: string;
      packageWeight?: number;
      weightUnit?: string;
      completed?: boolean;
      discrepancyNotes?: string;
      items?: Array<{ pickingTaskItemId: string; packedQuantity: number }>;
    }
  ): Promise<FulfillmentDetailView> {
    const res = await apiClient.post<ApiResponse<FulfillmentDetailView>>(
      `/fulfillments/${fulfillmentId}/pack`,
      payload,
      { headers: idempotencyHeaders(`ful-pack-${fulfillmentId}`) }
    );
    return requireData(res, 'packed fulfillment');
  },

  async prepareDispatch(fulfillmentId: string, notes?: string): Promise<FulfillmentDetailView> {
    const res = await apiClient.post<ApiResponse<FulfillmentDetailView>>(
      `/fulfillments/${fulfillmentId}/prepare-dispatch`,
      { notes },
      { headers: idempotencyHeaders(`ful-prep-${fulfillmentId}`) }
    );
    return requireData(res, 'prepared dispatch');
  },

  async dispatchFulfillment(
    fulfillmentId: string,
    payload?: { dispatchNumber?: string; carrierReference?: string; notes?: string }
  ): Promise<FulfillmentDetailView> {
    const res = await apiClient.post<ApiResponse<FulfillmentDetailView>>(
      `/fulfillments/${fulfillmentId}/dispatch`,
      payload ?? {},
      { headers: idempotencyHeaders(`ful-disp-${fulfillmentId}`) }
    );
    return requireData(res, 'dispatched fulfillment');
  },

  async failFulfillment(fulfillmentId: string, reason: string): Promise<FulfillmentDetailView> {
    const res = await apiClient.post<ApiResponse<FulfillmentDetailView>>(
      `/fulfillments/${fulfillmentId}/fail`,
      { reason },
      { headers: idempotencyHeaders(`ful-fail-${fulfillmentId}`) }
    );
    return requireData(res, 'failed fulfillment');
  },

  async cancelFulfillment(fulfillmentId: string, reason: string): Promise<FulfillmentDetailView> {
    const res = await apiClient.post<ApiResponse<FulfillmentDetailView>>(
      `/fulfillments/${fulfillmentId}/cancel`,
      { reason },
      { headers: idempotencyHeaders(`ful-can-${fulfillmentId}`) }
    );
    return requireData(res, 'cancelled fulfillment');
  },
};

