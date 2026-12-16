import type { ApiResponse, PagedResponse } from '../types/api';
import type {
  AllocationSuggestionView,
  CreateCustomerAddressCommand,
  CreateCustomerCommand,
  CreateSalesOrderCommand,
  CustomerAddressView,
  CustomerDetailView,
  CustomerView,
  PaymentAllocationView,
  PaymentDetailView,
  PaymentView,
  RecordPaymentCommand,
  SalesOrderDetailView,
  SalesOrderView,
} from '../types/sales';
import { apiClient } from './apiClient';
import { idempotencyHeaders } from './idempotency';

function requireData<T>(response: { data: ApiResponse<T> }, label: string): T {
  if (response.data.data === null || response.data.data === undefined) {
    throw new Error(`Missing ${label} response payload`);
  }
  return response.data.data;
}

export const salesService = {
  async listCustomers(params?: {
    search?: string;
    status?: string;
    customerType?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<CustomerView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<CustomerView>>>('/customers', {
      params,
    });
    return requireData(res, 'customers');
  },

  async getCustomerDetail(customerId: string): Promise<CustomerDetailView> {
    const res = await apiClient.get<ApiResponse<CustomerDetailView>>(
      `/customers/${customerId}/details`
    );
    return requireData(res, 'customer detail');
  },

  async createCustomer(command: CreateCustomerCommand): Promise<CustomerView> {
    const res = await apiClient.post<ApiResponse<CustomerView>>('/customers', command);
    return requireData(res, 'created customer');
  },

  async addCustomerAddress(
    customerId: string,
    command: CreateCustomerAddressCommand
  ): Promise<CustomerAddressView> {
    const res = await apiClient.post<ApiResponse<CustomerAddressView>>(
      `/customers/${customerId}/addresses`,
      command
    );
    return requireData(res, 'customer address');
  },

  async updateCustomerStatus(
    customerId: string,
    action: 'activate' | 'deactivate' | 'suspend'
  ): Promise<CustomerView> {
    const res = await apiClient.post<ApiResponse<CustomerView>>(
      `/customers/${customerId}/${action}`,
      {}
    );
    return requireData(res, 'updated customer');
  },

  async listOrders(params?: {
    customerId?: string;
    warehouseId?: string;
    status?: string;
    orderSource?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<SalesOrderView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<SalesOrderView>>>('/orders', {
      params,
    });
    return requireData(res, 'sales orders');
  },

  async getOrder(orderId: string): Promise<SalesOrderDetailView> {
    const res = await apiClient.get<ApiResponse<SalesOrderDetailView>>(`/orders/${orderId}`);
    return requireData(res, 'sales order detail');
  },

  async suggestAllocations(
    lines: Array<{ productVariantId: string; quantity: number; preferredWarehouseId?: string }>
  ): Promise<AllocationSuggestionView> {
    const res = await apiClient.post<ApiResponse<AllocationSuggestionView>>(
      '/orders/allocation-suggestions',
      { lines }
    );
    return requireData(res, 'allocation suggestion');
  },

  async createOrder(command: CreateSalesOrderCommand): Promise<SalesOrderDetailView> {
    const res = await apiClient.post<ApiResponse<SalesOrderDetailView>>('/orders', command, {
      headers: idempotencyHeaders('order-create'),
    });
    return requireData(res, 'created sales order');
  },

  async submitOrder(orderId: string, notes?: string): Promise<SalesOrderDetailView> {
    const res = await apiClient.post<ApiResponse<SalesOrderDetailView>>(
      `/orders/${orderId}/submit`,
      { notes },
      { headers: idempotencyHeaders(`order-sub-${orderId}`) }
    );
    return requireData(res, 'submitted sales order');
  },

  async confirmOrder(orderId: string, notes?: string): Promise<SalesOrderDetailView> {
    const res = await apiClient.post<ApiResponse<SalesOrderDetailView>>(
      `/orders/${orderId}/confirm`,
      { notes },
      { headers: idempotencyHeaders(`order-cnf-${orderId}`) }
    );
    return requireData(res, 'confirmed sales order');
  },

  async cancelOrder(orderId: string, reason: string): Promise<SalesOrderDetailView> {
    const res = await apiClient.post<ApiResponse<SalesOrderDetailView>>(
      `/orders/${orderId}/cancel`,
      { reason },
      { headers: idempotencyHeaders(`order-can-${orderId}`) }
    );
    return requireData(res, 'cancelled sales order');
  },

  async expireStaleOrders(): Promise<number> {
    const res = await apiClient.post<ApiResponse<{ expiredCount: number }>>(
      '/orders/expire-stale',
      {}
    );
    return res.data.data?.expiredCount ?? 0;
  },

  async listPayments(params?: {
    customerId?: string;
    paymentMethod?: string;
    search?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<PaymentView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<PaymentView>>>('/payments', {
      params,
    });
    return requireData(res, 'payments');
  },

  async getPayment(paymentId: string): Promise<PaymentDetailView> {
    const res = await apiClient.get<ApiResponse<PaymentDetailView>>(`/payments/${paymentId}`);
    return requireData(res, 'payment detail');
  },

  async listOrderAllocations(orderId: string): Promise<PaymentAllocationView[]> {
    const res = await apiClient.get<ApiResponse<PaymentAllocationView[]>>(
      `/payments/orders/${orderId}/allocations`
    );
    return res.data.data ?? [];
  },

  async recordPayment(command: RecordPaymentCommand): Promise<PaymentDetailView> {
    const res = await apiClient.post<ApiResponse<PaymentDetailView>>('/payments', command, {
      headers: idempotencyHeaders('pay-record'),
    });
    return requireData(res, 'recorded payment');
  },

  async allocatePayment(
    paymentId: string,
    allocations: Array<{ salesOrderId: string; allocatedAmount: number; notes?: string }>
  ): Promise<PaymentDetailView> {
    const res = await apiClient.post<ApiResponse<PaymentDetailView>>(
      `/payments/${paymentId}/allocations`,
      { allocations },
      { headers: idempotencyHeaders(`pay-alloc-${paymentId}`) }
    );
    return requireData(res, 'payment allocation');
  },
};

