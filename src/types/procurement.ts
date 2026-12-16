export interface PurchaseOrderView {
  id: string;
  companyId: string;
  poNumber: string;
  supplierId: string;
  warehouseId: string;
  purchaseRequestId: string | null;
  supplierCodeSnapshot: string | null;
  supplierNameSnapshot: string;
  currency: string;
  subtotalAmount: number;
  totalAmount: number;
  expectedDeliveryDate: string | null;
  status: string;
  createdAt: string;
}

export interface PurchaseOrderItemView {
  id: string;
  purchaseRequestItemId: string | null;
  productVariantId: string;
  skuSnapshot: string;
  supplierSkuSnapshot: string | null;
  productNameSnapshot: string;
  variantNameSnapshot: string;
  orderedQuantity: number;
  receivedQuantity: number;
  outstandingQuantity: number;
  rejectedQuantity: number;
  shortDeliveredQuantity: number;
  unitPrice: number;
  lineTotal: number;
  notes: string | null;
}

export interface ApprovalHistoryView {
  id: string;
  decision?: string;
  action?: string;
  actorUserId?: string;
  notes?: string | null;
  reason?: string | null;
  occurredAt: string;
}

export interface ReceiptProgressSummaryView {
  goodsReceiptId: string;
  receiptNumber: string;
  supplierDeliveryNote: string | null;
  inspectionStatus: string;
  receivedByUserId: string | null;
  inspectedByUserId: string | null;
  receivedAt: string;
}

export interface PurchaseOrderDetailView extends PurchaseOrderView {
  approvalRequiredSnapshot: boolean;
  createdByUserId: string | null;
  submittedAt: string | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
  rejectedByUserId: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  cancelledByUserId: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  notes: string | null;
  items: PurchaseOrderItemView[];
  approvalHistory: ApprovalHistoryView[];
  receipts: ReceiptProgressSummaryView[];
}

export interface CreatePurchaseOrderCommand {
  poNumber: string;
  supplierId: string;
  warehouseId: string;
  currency?: string;
  expectedDeliveryDate?: string;
  notes?: string;
  items: Array<{
    productVariantId: string;
    orderedQuantity: number;
    unitPrice?: number;
    notes?: string;
  }>;
}

export interface PurchaseRequestView {
  id: string;
  companyId: string;
  requestNumber: string;
  warehouseId: string;
  title: string;
  neededByDate: string | null;
  status: string;
  requestedByUserId: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  createdAt: string;
}

export interface PurchaseRequestDetailView extends PurchaseRequestView {
  justification?: string | null;
  items?: Array<{
    id: string;
    productVariantId: string;
    preferredSupplierId: string | null;
    skuSnapshot?: string;
    productNameSnapshot?: string;
    variantNameSnapshot?: string;
    requestedQuantity: number;
    convertedQuantity?: number;
    remainingQuantity?: number;
    estimatedUnitPrice: number | null;
    notes: string | null;
  }>;
}

export interface CreatePurchaseRequestCommand {
  requestNumber: string;
  warehouseId: string;
  title: string;
  justification?: string;
  neededByDate?: string;
  items: Array<{
    productVariantId: string;
    preferredSupplierId?: string;
    requestedQuantity: number;
    estimatedUnitPrice?: number;
    notes?: string;
  }>;
}

export interface GoodsReceiptItemView {
  id: string;
  purchaseOrderItemId: string;
  productVariantId: string;
  acceptedQuantity: number;
  damagedQuantity: number;
  quarantinedQuantity: number;
  rejectedQuantity: number;
  shortDeliveredQuantity: number;
  unitCost: number | null;
  currency: string | null;
  batchNumber: string | null;
  manufactureDate: string | null;
  expiryDate: string | null;
  acceptedSerialNumbers: string[] | null;
  damagedSerialNumbers: string[] | null;
  quarantinedSerialNumbers: string[] | null;
  inspectionOutcome: string;
  discrepancyReason: string | null;
  inventoryMovementId: string | null;
}

export interface GoodsReceiptView {
  id: string;
  companyId: string;
  receiptNumber: string;
  purchaseOrderId: string;
  supplierId: string;
  warehouseId: string;
  supplierDeliveryNote: string | null;
  receivedByUserId: string | null;
  inspectedByUserId: string | null;
  receivedAt: string;
  inspectionStatus: string;
  notes: string | null;
  items: GoodsReceiptItemView[];
  createdAt: string;
}

export interface ReceivablePurchaseOrderView {
  id: string;
  companyId: string;
  poNumber: string;
  supplierId: string;
  warehouseId: string;
  supplierCodeSnapshot: string | null;
  supplierNameSnapshot: string;
  expectedDeliveryDate: string | null;
  status: string;
  createdAt: string;
}

export interface ReceivablePurchaseOrderItemView {
  id: string;
  productVariantId: string;
  skuSnapshot: string;
  supplierSkuSnapshot: string | null;
  productNameSnapshot: string;
  variantNameSnapshot: string;
  orderedQuantity: number;
  receivedQuantity: number;
  outstandingQuantity: number;
  rejectedQuantity: number;
  shortDeliveredQuantity: number;
  notes: string | null;
}

export interface ReceivablePurchaseOrderDetailView extends ReceivablePurchaseOrderView {
  notes: string | null;
  items: ReceivablePurchaseOrderItemView[];
}

export interface CreateGoodsReceiptCommand {
  receiptNumber: string;
  purchaseOrderId: string;
  warehouseId?: string;
  supplierDeliveryNote?: string;
  notes?: string;
  items: Array<{
    purchaseOrderItemId: string;
    acceptedQuantity: number;
    damagedQuantity?: number;
    quarantinedQuantity?: number;
    rejectedQuantity?: number;
    shortDeliveredQuantity?: number;
    batchNumber?: string;
    manufactureDate?: string;
    expiryDate?: string;
    acceptedSerialNumbers?: string[];
    damagedSerialNumbers?: string[];
    quarantinedSerialNumbers?: string[];
    discrepancyReason?: string;
  }>;
}

