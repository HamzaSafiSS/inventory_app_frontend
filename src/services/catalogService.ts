import type { ApiResponse, PagedResponse } from '../types/api';
import type {
  CategoryView,
  CreateCategoryCommand,
  CreateProductAttributeCommand,
  CreateProductCommand,
  CreateProductImageCommand,
  CreateProductVariantCommand,
  CreateUnitOfMeasureCommand,
  ProductAttributeView,
  ProductDetailView,
  ProductImageView,
  ProductVariantView,
  ProductView,
  TrackingConfigurationCommand,
  TrackingConfigurationView,
  UnitOfMeasureView,
  UpdateProductCommand,
  UpdateProductVariantCommand,
  VariantAttributeValueView,
} from '../types/catalog';
import { apiClient } from './apiClient';

function requireData<T>(response: { data: ApiResponse<T> }, label: string): T {
  if (response.data.data === null || response.data.data === undefined) {
    throw new Error(`Missing ${label} response payload`);
  }
  return response.data.data;
}

export const catalogService = {
  async listProducts(params?: {
    search?: string;
    categoryId?: string;
    status?: string;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PagedResponse<ProductView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<ProductView>>>('/products', {
      params,
    });
    return requireData(res, 'products');
  },

  async getProduct(productId: string): Promise<ProductDetailView> {
    const res = await apiClient.get<ApiResponse<ProductDetailView>>(`/products/${productId}`);
    return requireData(res, 'product detail');
  },

  async createProduct(command: CreateProductCommand): Promise<ProductView> {
    const res = await apiClient.post<ApiResponse<ProductView>>('/products', command);
    return requireData(res, 'created product');
  },

  async updateProduct(productId: string, command: UpdateProductCommand): Promise<ProductView> {
    const res = await apiClient.patch<ApiResponse<ProductView>>(`/products/${productId}`, command);
    return requireData(res, 'updated product');
  },

  async activateProduct(productId: string): Promise<ProductView> {
    const res = await apiClient.post<ApiResponse<ProductView>>(`/products/${productId}/activate`, {});
    return requireData(res, 'activated product');
  },

  async deactivateProduct(productId: string): Promise<ProductView> {
    const res = await apiClient.post<ApiResponse<ProductView>>(`/products/${productId}/deactivate`, {});
    return requireData(res, 'deactivated product');
  },

  async createVariant(
    productId: string,
    command: CreateProductVariantCommand
  ): Promise<ProductVariantView> {
    const res = await apiClient.post<ApiResponse<ProductVariantView>>(
      `/products/${productId}/variants`,
      command
    );
    return requireData(res, 'created variant');
  },

  async addProductImage(
    productId: string,
    command: CreateProductImageCommand
  ): Promise<ProductImageView> {
    const res = await apiClient.post<ApiResponse<ProductImageView>>(
      `/products/${productId}/images`,
      command
    );
    return requireData(res, 'created product image');
  },

  async deleteProductImage(productId: string, imageId: string): Promise<void> {
    await apiClient.delete(`/products/${productId}/images/${imageId}`);
  },

  async listVariants(params?: {
    search?: string;
    productId?: string;
    status?: string;
    page?: number;
    size?: number;
    sort?: string;
  }): Promise<PagedResponse<ProductVariantView>> {
    const res = await apiClient.get<ApiResponse<PagedResponse<ProductVariantView>>>('/variants', {
      params,
    });
    return requireData(res, 'variants');
  },

  async getVariant(variantId: string): Promise<ProductVariantView> {
    const res = await apiClient.get<ApiResponse<ProductVariantView>>(`/variants/${variantId}`);
    return requireData(res, 'variant');
  },

  async updateVariant(
    variantId: string,
    command: UpdateProductVariantCommand
  ): Promise<ProductVariantView> {
    const res = await apiClient.patch<ApiResponse<ProductVariantView>>(
      `/variants/${variantId}`,
      command
    );
    return requireData(res, 'updated variant');
  },

  async activateVariant(variantId: string): Promise<ProductVariantView> {
    const res = await apiClient.post<ApiResponse<ProductVariantView>>(`/variants/${variantId}/activate`, {});
    return requireData(res, 'activated variant');
  },

  async deactivateVariant(variantId: string): Promise<ProductVariantView> {
    const res = await apiClient.post<ApiResponse<ProductVariantView>>(
      `/variants/${variantId}/deactivate`,
      {}
    );
    return requireData(res, 'deactivated variant');
  },

  async updateTrackingConfiguration(
    variantId: string,
    command: TrackingConfigurationCommand
  ): Promise<TrackingConfigurationView> {
    const res = await apiClient.put<ApiResponse<TrackingConfigurationView>>(
      `/variants/${variantId}/tracking-configuration`,
      command
    );
    return requireData(res, 'tracking configuration');
  },

  async upsertVariantAttribute(
    variantId: string,
    attributeId: string,
    attributeValue: string
  ): Promise<VariantAttributeValueView> {
    const res = await apiClient.put<ApiResponse<VariantAttributeValueView>>(
      `/variants/${variantId}/attributes/${attributeId}`,
      { attributeValue }
    );
    return requireData(res, 'variant attribute');
  },

  async listCategories(params?: { status?: string; search?: string }): Promise<CategoryView[]> {
    const res = await apiClient.get<ApiResponse<CategoryView[]>>('/categories', { params });
    return res.data.data ?? [];
  },

  async createCategory(command: CreateCategoryCommand): Promise<CategoryView> {
    const res = await apiClient.post<ApiResponse<CategoryView>>('/categories', command);
    return requireData(res, 'category');
  },

  async listUnitsOfMeasure(params?: {
    status?: string;
    search?: string;
  }): Promise<UnitOfMeasureView[]> {
    const res = await apiClient.get<ApiResponse<UnitOfMeasureView[]>>('/units-of-measure', {
      params,
    });
    return res.data.data ?? [];
  },

  async createUnitOfMeasure(command: CreateUnitOfMeasureCommand): Promise<UnitOfMeasureView> {
    const res = await apiClient.post<ApiResponse<UnitOfMeasureView>>('/units-of-measure', command);
    return requireData(res, 'unit of measure');
  },

  async listAttributes(params?: { status?: string }): Promise<ProductAttributeView[]> {
    const res = await apiClient.get<ApiResponse<ProductAttributeView[]>>('/attributes', { params });
    return res.data.data ?? [];
  },

  async createAttribute(command: CreateProductAttributeCommand): Promise<ProductAttributeView> {
    const res = await apiClient.post<ApiResponse<ProductAttributeView>>('/attributes', command);
    return requireData(res, 'attribute');
  },
};

