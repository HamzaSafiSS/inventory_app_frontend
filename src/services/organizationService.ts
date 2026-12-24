import type { ApiResponse } from '../types/api';
import type {
  BranchView,
  CreateBranchCommand,
  CreateWarehouseCommand,
  OrganizationHierarchyBranchView,
  UpdateBranchCommand,
  UpdateWarehouseCommand,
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

  async createBranch(command: CreateBranchCommand): Promise<BranchView> {
    const response = await apiClient.post<ApiResponse<BranchView>>('/branches', command);
    return response.data.data!;
  },

  async updateBranch(branchId: string, command: UpdateBranchCommand): Promise<BranchView> {
    const response = await apiClient.patch<ApiResponse<BranchView>>(
      `/branches/${branchId}`,
      command
    );
    return response.data.data!;
  },

  async activateBranch(branchId: string): Promise<BranchView> {
    const response = await apiClient.post<ApiResponse<BranchView>>(
      `/branches/${branchId}/activate`
    );
    return response.data.data!;
  },

  async deactivateBranch(branchId: string): Promise<BranchView> {
    const response = await apiClient.post<ApiResponse<BranchView>>(
      `/branches/${branchId}/deactivate`
    );
    return response.data.data!;
  },

  async listWarehouses(branchId?: string): Promise<WarehouseView[]> {
    const response = await apiClient.get<ApiResponse<WarehouseView[]>>('/warehouses', {
      params: branchId ? { branchId } : undefined,
    });
    return response.data.data ?? [];
  },

  async createWarehouse(command: CreateWarehouseCommand): Promise<WarehouseView> {
    const response = await apiClient.post<ApiResponse<WarehouseView>>('/warehouses', command);
    return response.data.data!;
  },

  async updateWarehouse(
    warehouseId: string,
    command: UpdateWarehouseCommand
  ): Promise<WarehouseView> {
    const response = await apiClient.patch<ApiResponse<WarehouseView>>(
      `/warehouses/${warehouseId}`,
      command
    );
    return response.data.data!;
  },

  async activateWarehouse(warehouseId: string): Promise<WarehouseView> {
    const response = await apiClient.post<ApiResponse<WarehouseView>>(
      `/warehouses/${warehouseId}/activate`
    );
    return response.data.data!;
  },

  async deactivateWarehouse(warehouseId: string): Promise<WarehouseView> {
    const response = await apiClient.post<ApiResponse<WarehouseView>>(
      `/warehouses/${warehouseId}/deactivate`
    );
    return response.data.data!;
  },
};

