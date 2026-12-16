import type { ApiResponse, PagedResponse } from '../types/api';
import type {
  CreateRefundCommand,
  CreateReturnCommand,
  InspectReturnCommand,
  RefundDetailView,
  RefundView,
  ReturnDetailView,
  ReturnView,
} from '../types/sales';
import { apiClient } from './apiClient';
import { idempotencyHeaders } from './idempotency';

function requireData<T>(response: { data: ApiResponse<T> }, label: string): T {
  if (response.data.data === null || response.data.data === undefined) {
    throw new Error(`Missing ${label} response payload`);
  }
  return response.data.data;
}

export const returnsService = {
  async listReturns(params?: {
    salesOrderId?: string;
    status?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<ReturnView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<ReturnView>>>('/returns', {
      params,
    });
    return requireData(res, 'returns');
  },

  async getReturn(returnId: string): Promise<ReturnDetailView> {
    const res = await apiClient.get<ApiResponse<ReturnDetailView>>(`/returns/${returnId}`);
    return requireData(res, 'return detail');
  },

  async createReturn(command: CreateReturnCommand): Promise<ReturnDetailView> {
    const res = await apiClient.post<ApiResponse<ReturnDetailView>>('/returns', command, {
      headers: idempotencyHeaders('ret-create'),
    });
    return requireData(res, 'created return');
  },

  async approveReturn(returnId: string, notes?: string): Promise<ReturnDetailView> {
    const res = await apiClient.post<ApiResponse<ReturnDetailView>>(
      `/returns/${returnId}/approve`,
      { notes },
      { headers: idempotencyHeaders(`ret-app-${returnId}`) }
    );
    return requireData(res, 'approved return');
  },

  async rejectReturn(returnId: string, reason: string, notes?: string): Promise<ReturnDetailView> {
    const res = await apiClient.post<ApiResponse<ReturnDetailView>>(
      `/returns/${returnId}/reject`,
      { reason, notes },
      { headers: idempotencyHeaders(`ret-rej-${returnId}`) }
    );
    return requireData(res, 'rejected return');
  },

  async inspectReturn(returnId: string, command: InspectReturnCommand): Promise<ReturnDetailView> {
    const res = await apiClient.post<ApiResponse<ReturnDetailView>>(
      `/returns/${returnId}/inspect`,
      command,
      { headers: idempotencyHeaders(`ret-insp-${returnId}`) }
    );
    return requireData(res, 'inspected return');
  },

  async listRefunds(params?: {
    salesOrderId?: string;
    returnRequestId?: string;
    status?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<RefundView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<RefundView>>>('/refunds', {
      params,
    });
    return requireData(res, 'refunds');
  },

  async getRefund(refundId: string): Promise<RefundDetailView> {
    const res = await apiClient.get<ApiResponse<RefundDetailView>>(`/refunds/${refundId}`);
    return requireData(res, 'refund detail');
  },

  async createRefund(command: CreateRefundCommand): Promise<RefundDetailView> {
    const res = await apiClient.post<ApiResponse<RefundDetailView>>('/refunds', command, {
      headers: idempotencyHeaders('ref-create'),
    });
    return requireData(res, 'created refund');
  },

  async recordRefund(
    refundId: string,
    payload: { paymentReference?: string; notes?: string }
  ): Promise<RefundDetailView> {
    const res = await apiClient.post<ApiResponse<RefundDetailView>>(
      `/refunds/${refundId}/record`,
      payload,
      { headers: idempotencyHeaders(`ref-rec-${refundId}`) }
    );
    return requireData(res, 'recorded refund');
  },
};

