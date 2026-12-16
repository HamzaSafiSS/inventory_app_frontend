import type { ApiResponse, PagedResponse } from '../types/api';
import type {
  AdminNotificationSummaryView,
  AdminNotificationView,
  BackgroundJobDetailView,
  BackgroundJobView,
  BackgroundMonitoringSummaryView,
  NotificationPreferencesView,
  NotificationView,
  OutboxEventView,
} from '../types/operations';
import { apiClient } from './apiClient';

function requireData<T>(response: { data: ApiResponse<T> }, label: string): T {
  if (response.data.data === null || response.data.data === undefined) {
    throw new Error(`Missing ${label} response payload`);
  }
  return response.data.data;
}

export const notificationService = {
  async listMyNotifications(params?: {
    status?: string;
    channel?: string;
    unreadOnly?: boolean;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<NotificationView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<NotificationView>>>(
      '/notifications',
      { params }
    );
    return requireData(res, 'notifications');
  },

  async markRead(notificationId: string): Promise<NotificationView> {
    const res = await apiClient.post<ApiResponse<NotificationView>>(
      `/notifications/${notificationId}/read`,
      {}
    );
    return requireData(res, 'marked notification');
  },

  async markAllRead(): Promise<number> {
    const res = await apiClient.post<ApiResponse<{ updated: number }>>('/notifications/read-all', {});
    return res.data.data?.updated ?? 0;
  },

  async getPreferences(): Promise<NotificationPreferencesView> {
    const res = await apiClient.get<ApiResponse<NotificationPreferencesView>>(
      '/notification-preferences'
    );
    return requireData(res, 'notification preferences');
  },

  async updatePreferences(
    preferences: Array<{ notificationType: string; channel: string; enabled: boolean }>
  ): Promise<NotificationPreferencesView> {
    const res = await apiClient.put<ApiResponse<NotificationPreferencesView>>(
      '/notification-preferences',
      { preferences }
    );
    return requireData(res, 'updated notification preferences');
  },

  async getAdminNotificationSummary(): Promise<AdminNotificationSummaryView> {
    const res = await apiClient.get<ApiResponse<AdminNotificationSummaryView>>(
      '/admin/notifications/summary'
    );
    return requireData(res, 'admin notification summary');
  },

  async listAdminNotifications(params?: {
    status?: string;
    channel?: string;
    recipientType?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<AdminNotificationView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<AdminNotificationView>>>(
      '/admin/notifications',
      { params }
    );
    return requireData(res, 'admin notifications');
  },

  async getBackgroundJobSummary(): Promise<BackgroundMonitoringSummaryView> {
    const res = await apiClient.get<ApiResponse<BackgroundMonitoringSummaryView>>(
      '/admin/background-jobs/summary'
    );
    return requireData(res, 'background job summary');
  },

  async listBackgroundJobs(params?: {
    status?: string;
    jobType?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<BackgroundJobView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<BackgroundJobView>>>(
      '/admin/background-jobs',
      { params }
    );
    return requireData(res, 'background jobs');
  },

  async getBackgroundJob(jobId: string): Promise<BackgroundJobDetailView> {
    const res = await apiClient.get<ApiResponse<BackgroundJobDetailView>>(
      `/admin/background-jobs/${jobId}`
    );
    return requireData(res, 'background job detail');
  },

  async retryBackgroundJob(jobId: string, reason?: string): Promise<BackgroundJobDetailView> {
    const res = await apiClient.post<ApiResponse<BackgroundJobDetailView>>(
      `/admin/background-jobs/${jobId}/retry`,
      { reason }
    );
    return requireData(res, 'retried background job');
  },

  async cancelBackgroundJob(jobId: string, reason?: string): Promise<BackgroundJobDetailView> {
    const res = await apiClient.post<ApiResponse<BackgroundJobDetailView>>(
      `/admin/background-jobs/${jobId}/cancel`,
      { reason }
    );
    return requireData(res, 'cancelled background job');
  },

  async listOutboxEvents(params?: {
    status?: string;
    eventType?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<OutboxEventView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<OutboxEventView>>>(
      '/admin/outbox-events',
      { params }
    );
    return requireData(res, 'outbox events');
  },
};

