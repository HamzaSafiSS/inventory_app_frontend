import type { ApiResponse, PagedResponse } from '../types/api';
import type { CompanyView, CreateCompanyCommand, PlatformUserView } from '../types/auth';
import { apiClient } from './apiClient';

export const companyService = {
  async createCompany(command: CreateCompanyCommand): Promise<CompanyView> {
    const response = await apiClient.post<ApiResponse<CompanyView>>('/companies', command);
    if (!response.data.data) {
      throw new Error('Missing created company payload');
    }
    return response.data.data;
  },

  async listPlatformCompanies(params?: {
    search?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<CompanyView>> {
    const response = await apiClient.get<ApiResponse<PagedResponse<CompanyView>>>(
      '/platform/companies',
      { params }
    );
    return (
      response.data.data ?? {
        items: [],
        page: 0,
        size: params?.size ?? 20,
        totalElements: 0,
        totalPages: 0,
      }
    );
  },

  async activatePlatformCompany(companyId: string): Promise<CompanyView> {
    const response = await apiClient.post<ApiResponse<CompanyView>>(
      `/platform/companies/${companyId}/activate`,
      {}
    );
    if (!response.data.data) {
      throw new Error('Missing company payload');
    }
    return response.data.data;
  },

  async deactivatePlatformCompany(companyId: string): Promise<CompanyView> {
    const response = await apiClient.post<ApiResponse<CompanyView>>(
      `/platform/companies/${companyId}/deactivate`,
      {}
    );
    if (!response.data.data) {
      throw new Error('Missing company payload');
    }
    return response.data.data;
  },

  async listPlatformUsers(params?: {
    search?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<PlatformUserView>> {
    const response = await apiClient.get<ApiResponse<PagedResponse<PlatformUserView>>>(
      '/platform/users',
      { params }
    );
    return (
      response.data.data ?? {
        items: [],
        page: 0,
        size: params?.size ?? 20,
        totalElements: 0,
        totalPages: 0,
      }
    );
  },
};

