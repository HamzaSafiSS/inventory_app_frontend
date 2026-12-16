export interface PortalOrderLineInput {
  productVariantId: string;
  quantity: number;
  preferredWarehouseId?: string;
  notes?: string;
}

export interface CreatePortalOrderCommand {
  orderNumber: string;
  customerId: string;
  deliveryAddressId?: string;
  shippingCharge?: number;
  confirmImmediately?: boolean;
  notes?: string;
  items: PortalOrderLineInput[];
}

export interface OrderActionNoteCommand {
  reason?: string;
  notes?: string;
}

export interface CustomerAttemptTrackingView {
  attemptNumber: number;
  outcome: string;
  attemptedAt: string;
  nextAttemptAt: string | null;
}

export interface CustomerProofSummaryView {
  receivedByName: string;
  confirmedAt: string;
}

export interface CustomerShipmentTrackingView {
  deliveryId: string;
  deliveryNumber: string;
  trackingNumber: string | null;
  deliveryStatus: string;
  deliveryAddressSnapshot: string | null;
  scheduledAt: string | null;
  startedAt: string | null;
  deliveredAt: string | null;
  proofOfDelivery: CustomerProofSummaryView | null;
  attempts: CustomerAttemptTrackingView[];
}

export interface CustomerOrderTrackingView {
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  deliveryAddressSnapshot: string | null;
  createdAt: string;
  confirmedAt: string | null;
  shipments: CustomerShipmentTrackingView[];
}

