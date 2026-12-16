import type { ApiResponse, PagedResponse } from '../types/api';
import type {
  NotificationPreferencesView,
  NotificationView,
} from '../types/operations';
import type {
  CreatePortalOrderCommand,
  CustomerOrderTrackingView,
} from '../types/portal';
import type { SalesOrderDetailView, SalesOrderView } from '../types/sales';
import { apiClient } from './apiClient';
import { idempotencyHeaders } from './idempotency';

function requireData<T>(response: { data: ApiResponse<T> }, label: string): T {
  if (response.data.data === null || response.data.data === undefined) {
    throw new Error(`Missing ${label} response payload`);
  }
  return response.data.data;
}

export const portalService = {
  async listPortalOrders(params?: {
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PagedResponse<SalesOrderView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<SalesOrderView>>>(
      '/customer-portal/orders',
      { params }
    );
    return requireData(res, 'customer portal orders');
  },

  async getPortalOrder(orderId: string): Promise<SalesOrderDetailView> {
    const res = await apiClient.get<ApiResponse<SalesOrderDetailView>>(
      `/customer-portal/orders/${orderId}`
    );
    return requireData(res, 'customer portal order');
  },

  async createPortalOrder(command: CreatePortalOrderCommand): Promise<SalesOrderDetailView> {
    const res = await apiClient.post<ApiResponse<SalesOrderDetailView>>(
      '/customer-portal/orders',
      command,
      { headers: idempotencyHeaders('portal-order-create') }
    );
    return requireData(res, 'created portal order');
  },

  async confirmPortalOrder(orderId: string): Promise<SalesOrderDetailView> {
    const res = await apiClient.post<ApiResponse<SalesOrderDetailView>>(
      `/customer-portal/orders/${orderId}/confirm`,
      {},
      { headers: idempotencyHeaders(`portal-order-confirm-${orderId}`) }
    );
    return requireData(res, 'confirmed portal order');
  },

  async cancelPortalOrder(orderId: string, reason?: string): Promise<SalesOrderDetailView> {
    const res = await apiClient.post<ApiResponse<SalesOrderDetailView>>(
      `/customer-portal/orders/${orderId}/cancel`,
      reason ? { reason } : {},
      { headers: idempotencyHeaders(`portal-order-cancel-${orderId}`) }
    );
    return requireData(res, 'cancelled portal order');
  },

  async getPortalOrderTracking(orderId: string): Promise<CustomerOrderTrackingView> {
    const res = await apiClient.get<ApiResponse<CustomerOrderTrackingView>>(
      `/customer-portal/orders/${orderId}/tracking`
    );
    return requireData(res, 'customer order tracking');
  },

  async listPortalNotifications(params?: {
    status?: string;
    channel?: string;
    unreadOnly?: boolean;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PagedResponse<NotificationView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<NotificationView>>>(
      '/customer-portal/notifications',
      { params }
    );
    return requireData(res, 'customer portal notifications');
  },

  async getPortalNotification(notificationId: string): Promise<NotificationView> {
    const res = await apiClient.get<ApiResponse<NotificationView>>(
      `/customer-portal/notifications/${notificationId}`
    );
    return requireData(res, 'customer portal notification');
  },

  async markPortalNotificationRead(notificationId: string): Promise<NotificationView> {
    const res = await apiClient.post<ApiResponse<NotificationView>>(
      `/customer-portal/notifications/${notificationId}/read`,
      {}
    );
    return requireData(res, 'marked customer notification');
  },

  async markAllPortalNotificationsRead(): Promise<number> {
    const res = await apiClient.post<ApiResponse<{ updated: number }>>(
      '/customer-portal/notifications/read-all',
      {}
    );
    return res.data.data?.updated ?? 0;
  },

  async getPortalNotificationPreferences(): Promise<NotificationPreferencesView> {
    const res = await apiClient.get<ApiResponse<NotificationPreferencesView>>(
      '/customer-portal/notification-preferences'
    );
    return requireData(res, 'customer notification preferences');
  },

  async updatePortalNotificationPreferences(
    preferences: Array<{ notificationType: string; channel: string; enabled: boolean }>
  ): Promise<NotificationPreferencesView> {
    const res = await apiClient.put<ApiResponse<NotificationPreferencesView>>(
      '/customer-portal/notification-preferences',
      { preferences }
    );
    return requireData(res, 'updated customer notification preferences');
  },
};

