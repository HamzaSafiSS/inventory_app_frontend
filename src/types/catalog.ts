export interface CategoryView {
  id: string;
  companyId: string;
  parentCategoryId: string | null;
  categoryName: string;
  description: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface UnitOfMeasureView {
  id: string;
  companyId: string;
  unitName: string;
  unitSymbol: string;
  description: string | null;
  status: string;
  createdAt: string;
}

export interface ProductAttributeView {
  id: string;
  companyId: string;
  attributeName: string;
  attributeType: string;
  description: string | null;
  status: string;
  createdAt: string;
}

export interface TrackingConfigurationView {
  id: string;
  companyId: string;
  productVariantId: string;
  quantityTrackingEnabled: boolean;
  serialTrackingEnabled: boolean;
  batchTrackingEnabled: boolean;
  expiryTrackingEnabled: boolean;
  updatedAt: string;
}

export interface VariantAttributeValueView {
  id: string;
  companyId: string;
  productVariantId: string;
  productAttributeId: string;
  attributeName: string;
  attributeType: string;
  attributeValue: string;
}

export interface ProductVariantView {
  id: string;
  companyId: string;
  productId: string;
  productName: string;
  sku: string;
  variantName: string;
  barcode: string | null;
  sellingPrice: number;
  currency: string;
  unitOfMeasureId: string;
  unitSymbol: string;
  status: string;
  trackingConfiguration: TrackingConfigurationView | null;
  attributes: VariantAttributeValueView[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductImageView {
  id: string;
  companyId: string;
  productId: string;
  imageUrl: string;
  imageType: string;
  altText: string | null;
  displayOrder: number;
  createdAt: string;
}

export interface ProductView {
  id: string;
  companyId: string;
  categoryId: string;
  categoryName: string;
  productName: string;
  description: string | null;
  brand: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductDetailView extends ProductView {
  variants: ProductVariantView[];
  images: ProductImageView[];
}

export interface CreateProductCommand {
  categoryId: string;
  productName: string;
  description?: string;
  brand?: string;
}

export interface UpdateProductCommand {
  categoryId?: string;
  productName?: string;
  description?: string;
  brand?: string;
  status?: string;
}

export interface TrackingConfigurationCommand {
  quantityTrackingEnabled: boolean;
  serialTrackingEnabled: boolean;
  batchTrackingEnabled: boolean;
  expiryTrackingEnabled: boolean;
}

export interface CreateProductVariantCommand {
  sku: string;
  variantName: string;
  barcode?: string;
  sellingPrice: number;
  unitOfMeasureId: string;
  trackingConfiguration?: TrackingConfigurationCommand;
}

export interface UpdateProductVariantCommand {
  sku?: string;
  variantName?: string;
  barcode?: string;
  clearBarcode?: boolean;
  sellingPrice?: number;
  unitOfMeasureId?: string;
  status?: string;
}

export interface CreateProductImageCommand {
  imageUrl: string;
  imageType: string;
  altText?: string;
  displayOrder?: number;
}

export interface CreateCategoryCommand {
  parentCategoryId?: string | null;
  categoryName: string;
  description?: string;
}

export interface CreateUnitOfMeasureCommand {
  unitName: string;
  unitSymbol: string;
  description?: string;
}

export interface CreateProductAttributeCommand {
  attributeName: string;
  attributeType: string;
  description?: string;
}

export interface SupplierView {
  id: string;
  companyId: string;
  supplierCode: string | null;
  supplierName: string;
  businessRegistrationNumber: string | null;
  taxIdentificationNumber: string | null;
  email: string | null;
  phoneNumber: string | null;
  address: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierContactView {
  id: string;
  companyId: string;
  supplierId: string;
  contactName: string;
  email: string | null;
  phoneNumber: string | null;
  position: string | null;
  isPrimaryContact: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierProductView {
  id: string;
  companyId: string;
  supplierId: string;
  productVariantId: string;
  sku: string;
  variantName: string;
  productName: string;
  supplierSku: string | null;
  lastPurchasePrice: number | null;
  currency: string | null;
  isPreferredSupplier: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierDetailView extends SupplierView {
  contacts: SupplierContactView[];
  products: SupplierProductView[];
}

export interface CreateSupplierCommand {
  supplierCode?: string;
  supplierName: string;
  businessRegistrationNumber?: string;
  taxIdentificationNumber?: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
}

export interface CreateSupplierContactCommand {
  contactName: string;
  email?: string;
  phoneNumber?: string;
  position?: string;
  isPrimaryContact?: boolean;
}

export interface CreateSupplierProductCommand {
  productVariantId: string;
  supplierSku?: string;
  lastPurchasePrice?: number;
  currency?: string;
  isPreferredSupplier?: boolean;
}

