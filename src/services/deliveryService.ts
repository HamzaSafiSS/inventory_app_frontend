import type { ApiResponse, PagedResponse } from '../types/api';
import type { DeliveryDetailView, DeliveryView } from '../types/operations';
import { apiClient } from './apiClient';
import { idempotencyHeaders } from './idempotency';

function requireData<T>(response: { data: ApiResponse<T> }, label: string): T {
  if (response.data.data === null || response.data.data === undefined) {
    throw new Error(`Missing ${label} response payload`);
  }
  return response.data.data;
}

export const deliveryService = {
  async listDeliveries(params?: {
    salesOrderId?: string;
    fulfillmentId?: string;
    warehouseId?: string;
    status?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<DeliveryView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<DeliveryView>>>('/deliveries', {
      params,
    });
    return requireData(res, 'deliveries');
  },

  async getDelivery(deliveryId: string): Promise<DeliveryDetailView> {
    const res = await apiClient.get<ApiResponse<DeliveryDetailView>>(`/deliveries/${deliveryId}`);
    return requireData(res, 'delivery detail');
  },

  async createDelivery(command: {
    fulfillmentId: string;
    salesOrderId?: string;
    deliveryNumber?: string;
    trackingNumber?: string;
    deliveryAddressSnapshot?: string;
    scheduledAt?: string;
    deliveryPersonnelMembershipId?: string;
    notes?: string;
  }): Promise<DeliveryDetailView> {
    const res = await apiClient.post<ApiResponse<DeliveryDetailView>>('/deliveries', command, {
      headers: idempotencyHeaders('del-create'),
    });
    return requireData(res, 'created delivery');
  },

  async assignDelivery(
    deliveryId: string,
    payload: {
      deliveryPersonnelMembershipId: string;
      scheduledAt?: string;
      notes?: string;
    }
  ): Promise<DeliveryDetailView> {
    const res = await apiClient.post<ApiResponse<DeliveryDetailView>>(
      `/deliveries/${deliveryId}/assign`,
      payload,
      { headers: idempotencyHeaders(`del-assign-${deliveryId}`) }
    );
    return requireData(res, 'assigned delivery');
  },

  async startDelivery(
    deliveryId: string,
    payload?: { targetStatus?: string; notes?: string }
  ): Promise<DeliveryDetailView> {
    const res = await apiClient.post<ApiResponse<DeliveryDetailView>>(
      `/deliveries/${deliveryId}/start`,
      payload ?? {},
      { headers: idempotencyHeaders(`del-start-${deliveryId}`) }
    );
    return requireData(res, 'started delivery');
  },

  async recordAttempt(
    deliveryId: string,
    payload: {
      attemptStatus?: string;
      failureReason: string;
      notes?: string;
      nextAttemptAt?: string;
      markAsFailed?: boolean;
    }
  ): Promise<DeliveryDetailView> {
    const res = await apiClient.post<ApiResponse<DeliveryDetailView>>(
      `/deliveries/${deliveryId}/attempts`,
      payload,
      { headers: idempotencyHeaders(`del-att-${deliveryId}`) }
    );
    return requireData(res, 'recorded attempt');
  },

  async completeDelivery(
    deliveryId: string,
    payload: {
      receivedByName: string;
      signatureReference?: string;
      photoReference?: string;
      confirmationNotes?: string;
    }
  ): Promise<DeliveryDetailView> {
    const res = await apiClient.post<ApiResponse<DeliveryDetailView>>(
      `/deliveries/${deliveryId}/complete`,
      payload,
      { headers: idempotencyHeaders(`del-pod-${deliveryId}`) }
    );
    return requireData(res, 'completed delivery');
  },

  async failDelivery(
    deliveryId: string,
    payload: {
      failureReason: string;
      returnedToSender?: boolean;
      notes?: string;
    }
  ): Promise<DeliveryDetailView> {
    const res = await apiClient.post<ApiResponse<DeliveryDetailView>>(
      `/deliveries/${deliveryId}/fail`,
      payload,
      { headers: idempotencyHeaders(`del-fail-${deliveryId}`) }
    );
    return requireData(res, 'failed delivery');
  },
};

