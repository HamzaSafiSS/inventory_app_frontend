export interface CustomerView {
  id: string;
  companyId: string;
  customerType: string;
  customerName: string;
  email: string | null;
  phoneNumber: string | null;
  taxIdentificationNumber: string | null;
  status: string;
  createdAt: string;
}

export interface CustomerAddressView {
  id: string;
  companyId: string;
  customerId: string;
  addressType: string;
  country: string;
  region: string | null;
  city: string;
  subCity: string | null;
  street: string | null;
  addressDescription: string | null;
  isDefault: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerContactView {
  id: string;
  companyId: string;
  customerId: string;
  contactName: string;
  email: string | null;
  phoneNumber: string | null;
  position: string | null;
  isPrimaryContact: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerDetailView extends CustomerView {
  addresses: CustomerAddressView[];
  contacts: CustomerContactView[];
  updatedAt: string;
}

export interface CreateCustomerCommand {
  customerType: string;
  customerName: string;
  email?: string;
  phoneNumber?: string;
  taxIdentificationNumber?: string;
}

export interface CreateCustomerAddressCommand {
  addressType: string;
  country?: string;
  region?: string;
  city: string;
  subCity?: string;
  street?: string;
  addressDescription?: string;
  isDefault?: boolean;
}

export interface SalesOrderView {
  id: string;
  companyId: string;
  orderNumber: string;
  orderSource: string;
  customerId: string;
  customerNameSnapshot: string;
  primaryWarehouseId: string | null;
  currency: string;
  totalPayableAmount: number;
  paidAmount: number;
  outstandingBalance: number;
  status: string;
  reservationExpiresAt: string | null;
  createdAt: string;
}

export interface SalesOrderItemView {
  id: string;
  productVariantId: string;
  warehouseId: string | null;
  skuSnapshot: string;
  productNameSnapshot: string;
  variantNameSnapshot: string;
  orderedQuantity: number;
  dispatchedQuantity: number;
  deliveredQuantity: number;
  unitPrice: number;
  discountType: string | null;
  discountValue: number | null;
  discountAmount: number;
  lineSubtotal: number;
  lineNetAmount: number;
  notes: string | null;
}

export interface OrderStatusHistoryView {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  reason: string | null;
  actorUserId: string | null;
  actorType: string | null;
  occurredAt: string;
}

export interface SalesOrderDetailView extends SalesOrderView {
  externalSourceName: string | null;
  externalOrderReference: string | null;
  customerAccountId: string | null;
  deliveryAddressId: string | null;
  deliveryAddressSnapshot: string | null;
  subtotalAmount: number;
  itemDiscountTotal: number;
  orderDiscountType: string | null;
  orderDiscountValue: number | null;
  orderDiscountAmount: number;
  shippingCharge: number;
  taxExempt: boolean;
  taxLabelSnapshot: string | null;
  taxRatePercentSnapshot: number;
  taxableAmount: number;
  taxAmount: number;
  reservationId: string | null;
  reservationPolicySnapshot: string | null;
  createdByUserId: string | null;
  submittedAt: string | null;
  confirmedByUserId: string | null;
  confirmedAt: string | null;
  cancelledByUserId: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  notes: string | null;
  items: SalesOrderItemView[];
  statusHistory: OrderStatusHistoryView[];
}

export interface SuggestedWarehouseSlice {
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  availableQuantity: number;
  allocatedQuantity: number;
}

export interface AllocationLineSuggestion {
  productVariantId: string;
  requestedQuantity: number;
  totalAllocatedQuantity: number;
  fullySatisfiable: boolean;
  allocations: SuggestedWarehouseSlice[];
}

export interface AllocationSuggestionView {
  allLinesFullySatisfiable: boolean;
  lines: AllocationLineSuggestion[];
}

export interface CreateSalesOrderCommand {
  orderNumber: string;
  orderSource?: string;
  externalSourceName?: string;
  externalOrderReference?: string;
  customerId: string;
  deliveryAddressId?: string;
  primaryWarehouseId?: string;
  currency?: string;
  orderDiscountType?: string;
  orderDiscountValue?: number;
  shippingCharge?: number;
  taxExempt?: boolean;
  confirmImmediately?: boolean;
  notes?: string;
  items: Array<{
    productVariantId: string;
    warehouseId?: string;
    quantity: number;
    unitPrice?: number;
    discountType?: string;
    discountValue?: number;
    notes?: string;
  }>;
}

export interface PaymentView {
  id: string;
  companyId: string;
  paymentNumber: string;
  customerId: string;
  paymentMethod: 'CASH' | 'BANK_TRANSFER' | 'MOBILE_MONEY' | string;
  paymentReference: string | null;
  currency: string;
  amount: number;
  allocatedAmount: number;
  unallocatedAmount: number;
  receivedAt: string;
  recordedByUserId: string | null;
  createdAt: string;
}

export interface PaymentAllocationView {
  id: string;
  paymentId: string;
  salesOrderId: string;
  allocatedAmount: number;
  currency: string;
  allocatedByUserId: string | null;
  allocatedAt: string;
  notes: string | null;
}

export interface PaymentDetailView extends PaymentView {
  notes: string | null;
  allocations: PaymentAllocationView[];
}

export interface RecordPaymentCommand {
  paymentNumber: string;
  customerId: string;
  paymentMethod: 'CASH' | 'BANK_TRANSFER' | 'MOBILE_MONEY';
  paymentReference?: string;
  currency?: string;
  amount: number;
  receivedAt?: string;
  notes?: string;
  allocations?: Array<{
    salesOrderId: string;
    allocatedAmount: number;
    notes?: string;
  }>;
}

export interface ReturnInspectionView {
  id: string;
  inspectionStatus: string;
  disposition: string;
  acceptedQuantity: number;
  damagedQuantity: number;
  quarantinedQuantity: number;
  rejectedQuantity: number;
  inspectionNotes: string | null;
  inspectedByUserId: string | null;
  inspectedAt: string;
}

export interface ReturnItemView {
  id: string;
  salesOrderItemId: string;
  productVariantId: string;
  receivingWarehouseId: string | null;
  skuSnapshot: string;
  productNameSnapshot: string;
  variantNameSnapshot: string;
  requestedQuantity: number;
  approvedQuantity: number;
  receivedQuantity: number;
  restockedQuantity: number;
  damagedQuantity: number;
  quarantinedQuantity: number;
  rejectedQuantity: number;
  returnCondition: string | null;
  originalUnitCost: number | null;
  originalCostLayerId: string | null;
  currency: string | null;
  inspections: ReturnInspectionView[];
}

export interface ReturnView {
  id: string;
  companyId: string;
  returnNumber: string;
  salesOrderId: string;
  orderNumberSnapshot: string;
  customerId: string;
  customerNameSnapshot: string;
  returnReason: string;
  returnStatus: string;
  currency: string;
  requestedAt: string;
  requestedBy: string | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
  rejectedByUserId: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  completedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReturnDetailView {
  returnRequest: ReturnView;
  items: ReturnItemView[];
}

export interface CreateReturnCommand {
  salesOrderId: string;
  returnNumber?: string;
  returnReason: string;
  notes?: string;
  items: Array<{
    salesOrderItemId: string;
    quantity: number;
    returnCondition?: string;
  }>;
}

export interface InspectReturnCommand {
  notes?: string;
  items: Array<{
    returnItemId: string;
    receivedQuantity: number;
    restockedQuantity?: number;
    damagedQuantity?: number;
    quarantinedQuantity?: number;
    rejectedQuantity?: number;
    disposition: string;
    inspectionNotes?: string;
    batchNumber?: string;
    manufactureDate?: string;
    expiryDate?: string;
    restockedSerialNumbers?: string[];
    damagedSerialNumbers?: string[];
    quarantinedSerialNumbers?: string[];
  }>;
}

export interface RefundItemView {
  id: string;
  returnItemId: string;
  quantity: number;
  productAmount: number;
  discountAdjustment: number;
  taxAdjustment: number;
  shippingAdjustment: number;
  refundAmount: number;
  currency: string;
}

export interface RefundView {
  id: string;
  companyId: string;
  refundReference: string;
  returnRequestId: string;
  returnNumber: string;
  salesOrderId: string;
  orderNumber: string;
  currency: string;
  refundAmount: number;
  refundStatus: string;
  paymentReference: string | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
  settledAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RefundDetailView {
  refund: RefundView;
  items: RefundItemView[];
  orderPaidAmount: number;
  remainingRefundableAmount: number;
}

export interface CreateRefundCommand {
  returnRequestId: string;
  refundReference?: string;
  currency?: string;
  paymentReference?: string;
  notes?: string;
  items: Array<{
    returnItemId: string;
    quantity: number;
    productAmount: number;
    discountAdjustment?: number;
    taxAdjustment?: number;
    shippingAdjustment?: number;
    refundAmount: number;
  }>;
}

