import type { ApiResponse, PagedResponse } from '../types/api';
import type {
  CreateSupplierCommand,
  CreateSupplierContactCommand,
  CreateSupplierProductCommand,
  SupplierContactView,
  SupplierDetailView,
  SupplierProductView,
  SupplierView,
} from '../types/catalog';
import { apiClient } from './apiClient';

function requireData<T>(response: { data: ApiResponse<T> }, label: string): T {
  if (response.data.data === null || response.data.data === undefined) {
    throw new Error(`Missing ${label} response payload`);
  }
  return response.data.data;
}

export const supplierService = {
  async listSuppliers(params?: {
    search?: string;
    status?: string;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PagedResponse<SupplierView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<SupplierView>>>('/suppliers', {
      params,
    });
    return requireData(res, 'suppliers');
  },

  async getSupplier(supplierId: string): Promise<SupplierDetailView> {
    const res = await apiClient.get<ApiResponse<SupplierDetailView>>(`/suppliers/${supplierId}`);
    return requireData(res, 'supplier detail');
  },

  async createSupplier(command: CreateSupplierCommand): Promise<SupplierView> {
    const res = await apiClient.post<ApiResponse<SupplierView>>('/suppliers', command);
    return requireData(res, 'created supplier');
  },

  async updateSupplier(
    supplierId: string,
    command: Partial<CreateSupplierCommand> & { status?: string }
  ): Promise<SupplierView> {
    const res = await apiClient.patch<ApiResponse<SupplierView>>(`/suppliers/${supplierId}`, command);
    return requireData(res, 'updated supplier');
  },

  async activateSupplier(supplierId: string): Promise<SupplierView> {
    const res = await apiClient.post<ApiResponse<SupplierView>>(`/suppliers/${supplierId}/activate`, {});
    return requireData(res, 'activated supplier');
  },

  async deactivateSupplier(supplierId: string): Promise<SupplierView> {
    const res = await apiClient.post<ApiResponse<SupplierView>>(
      `/suppliers/${supplierId}/deactivate`,
      {}
    );
    return requireData(res, 'deactivated supplier');
  },

  async addContact(
    supplierId: string,
    command: CreateSupplierContactCommand
  ): Promise<SupplierContactView> {
    const res = await apiClient.post<ApiResponse<SupplierContactView>>(
      `/suppliers/${supplierId}/contacts`,
      command
    );
    return requireData(res, 'supplier contact');
  },

  async addSuppliedProduct(
    supplierId: string,
    command: CreateSupplierProductCommand
  ): Promise<SupplierProductView> {
    const res = await apiClient.post<ApiResponse<SupplierProductView>>(
      `/suppliers/${supplierId}/products`,
      command
    );
    return requireData(res, 'supplier product mapping');
  },

  async listSuppliedProducts(supplierId: string): Promise<SupplierProductView[]> {
    const res = await apiClient.get<ApiResponse<SupplierProductView[]>>(
      `/suppliers/${supplierId}/products`
    );
    return res.data.data ?? [];
  },
};

