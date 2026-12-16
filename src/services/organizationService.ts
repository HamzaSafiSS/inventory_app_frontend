import type { ApiResponse } from '../types/api';
import type {
  BranchView,
  OrganizationHierarchyBranchView,
  WarehouseView,
} from '../types/auth';
import { apiClient } from './apiClient';

export const organizationService = {
  async getHierarchy(): Promise<OrganizationHierarchyBranchView[]> {
    const response = await apiClient.get<ApiResponse<OrganizationHierarchyBranchView[]>>(
      '/organization/hierarchy'
    );
    return response.data.data ?? [];
  },

  async listBranches(): Promise<BranchView[]> {
    const response = await apiClient.get<ApiResponse<BranchView[]>>('/branches');
    return response.data.data ?? [];
  },

  async listWarehouses(branchId?: string): Promise<WarehouseView[]> {
    const response = await apiClient.get<ApiResponse<WarehouseView[]>>('/warehouses', {
      params: branchId ? { branchId } : undefined,
    });
    return response.data.data ?? [];
  },
};

