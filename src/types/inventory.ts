export interface InventoryBalanceView {
  id: string;
  companyId: string;
  warehouseId: string;
  productVariantId: string;
  onHandQuantity: number;
  reservedQuantity: number;
  damagedQuantity: number;
  quarantinedQuantity: number;
  expiredQuantity: number;
  eligibleOnHandQuantity: number;
  availableQuantity: number;
  inTransitQuantity: number;
  updatedAt: string;
}

export interface AvailabilityView {
  companyId: string;
  warehouseId: string;
  productVariantId: string;
  onHandQuantity: number;
  reservedQuantity: number;
  damagedQuantity: number;
  quarantinedQuantity: number;
  expiredQuantity: number;
  eligibleOnHandQuantity: number;
  availableQuantity: number;
  inTransitQuantity: number;
}

export interface InventoryBatchView {
  id: string;
  companyId: string;
  warehouseId: string;
  productVariantId: string;
  batchNumber: string;
  manufactureDate: string | null;
  expiryDate: string | null;
  onHandQuantity: number;
  reservedQuantity: number;
  damagedQuantity: number;
  quarantinedQuantity: number;
  eligibleOnHandQuantity: number;
  availableQuantity: number;
  status: string;
}

export interface InventorySerialItemView {
  id: string;
  companyId: string;
  warehouseId: string;
  productVariantId: string;
  batchId: string | null;
  serialNumber: string;
  status: string;
  reservationId: string | null;
  transferId: string | null;
  costLayerId: string | null;
}

export interface MovementView {
  id: string;
  companyId: string;
  warehouseId: string;
  productVariantId: string;
  movementType: string;
  quantity: number;
  balanceBeforeOnHand: number;
  balanceAfterOnHand: number;
  reservedBefore: number;
  reservedAfter: number;
  unitCost: number | null;
  totalCost: number | null;
  currency: string | null;
  batchId: string | null;
  batchNumber: string | null;
  expiryDate: string | null;
  serialNumbers: string[] | null;
  referenceType: string | null;
  referenceId: string | null;
  referenceCode: string | null;
  reason: string | null;
  actorUserId: string | null;
  actorType: string | null;
  occurredAt: string;
}

export interface ReservationItemView {
  id: string;
  warehouseId: string;
  productVariantId: string;
  batchId: string | null;
  requestedQuantity: number;
  reservedQuantity: number;
  fulfilledQuantity: number;
  releasedQuantity: number;
  remainingReservedQuantity: number;
  serialNumbers: string[] | null;
}

export interface ReservationView {
  id: string;
  companyId: string;
  reservationReference: string;
  referenceType: string | null;
  referenceId: string | null;
  reservationPolicy: string | null;
  status: string;
  expiresAt: string | null;
  releasedAt: string | null;
  releaseReason: string | null;
  items: ReservationItemView[];
  createdAt: string;
}

export interface StockAdjustmentView {
  id: string;
  companyId: string;
  warehouseId: string;
  productVariantId: string;
  batchId: string | null;
  adjustmentType: string;
  quantity: number;
  unitCost: number | null;
  totalCost: number | null;
  currency: string | null;
  reasonCode: string;
  reasonNotes: string | null;
  referenceCode: string | null;
  movementId: string | null;
  adjustedByUserId: string | null;
  adjustedAt: string;
}

export interface CreateAdjustmentCommand {
  warehouseId: string;
  productVariantId: string;
  batchId?: string | null;
  adjustmentType: string;
  quantity: number;
  unitCost?: number;
  batchNumber?: string;
  manufactureDate?: string;
  expiryDate?: string;
  serialNumbers?: string[];
  sourcePool?: string;
  reasonCode: string;
  reasonNotes?: string;
  referenceCode?: string;
}

export interface StockCountItemView {
  id: string;
  productVariantId: string;
  batchId: string | null;
  expectedQuantity: number;
  countedQuantity: number | null;
  discrepancyQuantity: number | null;
  varianceReason: string | null;
  adjustmentApplied: boolean;
  movementId: string | null;
}

export interface StockCountView {
  id: string;
  companyId: string;
  warehouseId: string;
  countNumber: string;
  status: string;
  notes: string | null;
  startedByUserId: string | null;
  completedByUserId: string | null;
  completedAt: string | null;
  items: StockCountItemView[];
  createdAt: string;
}

export interface CreateStockCountCommand {
  warehouseId: string;
  countNumber: string;
  notes?: string;
  productVariantIds?: string[];
}

export interface CompleteStockCountCommand {
  applyAdjustments?: boolean;
  items: Array<{
    itemId: string;
    countedQuantity: number;
    unitCost?: number;
    varianceReason?: string;
  }>;
}

export interface StockTransferCostSliceView {
  costLayerId: string;
  originCostLayerId: string | null;
  quantity: number;
  unitCost: number | null;
  totalCost: number | null;
  currency: string | null;
}

export interface StockTransferItemView {
  id: string;
  productVariantId: string;
  sourceBatchId: string | null;
  batchNumber: string | null;
  manufactureDate: string | null;
  expiryDate: string | null;
  requestedQuantity: number;
  dispatchedQuantity: number;
  receivedQuantity: number;
  damagedQuantity: number;
  lostQuantity: number;
  remainingInTransitQuantity: number;
  discrepancyNotes: string | null;
  serialNumbers: string[] | null;
  costSlices: StockTransferCostSliceView[];
}

export interface StockTransferView {
  id: string;
  companyId: string;
  transferNumber: string;
  sourceWarehouseId: string;
  destinationWarehouseId: string;
  status: string;
  notes: string | null;
  createdByUserId: string | null;
  dispatchedByUserId: string | null;
  dispatchedAt: string | null;
  receivedByUserId: string | null;
  completedAt: string | null;
  items: StockTransferItemView[];
  createdAt: string;
}

export interface CreateTransferCommand {
  transferNumber: string;
  sourceWarehouseId: string;
  destinationWarehouseId: string;
  notes?: string;
  items: Array<{
    productVariantId: string;
    sourceBatchId?: string | null;
    quantity: number;
    serialNumbers?: string[];
  }>;
}

export interface ReceiveTransferCommand {
  notes?: string;
  items: Array<{
    transferItemId: string;
    receivedQuantity: number;
    damagedQuantity?: number;
    lostQuantity?: number;
    receivedSerialNumbers?: string[];
    damagedSerialNumbers?: string[];
    lostSerialNumbers?: string[];
    discrepancyNotes?: string;
  }>;
}

export interface CostLayerView {
  id: string;
  companyId: string;
  warehouseId: string;
  productVariantId: string;
  batchId: string | null;
  sourceType: string;
  sourceReferenceId: string | null;
  sourceReferenceCode: string | null;
  originCostLayerId: string | null;
  parentCostLayerId: string | null;
  unitCost: number;
  currency: string;
  initialQuantity: number;
  remainingQuantity: number;
  acquiredAt: string;
  receivedAt: string;
  status: string;
}

export interface CostTransactionView {
  id: string;
  companyId: string;
  warehouseId: string;
  productVariantId: string;
  costLayerId: string;
  inventoryMovementId: string | null;
  transactionType: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  currency: string;
  referenceType: string | null;
  referenceId: string | null;
  occurredAt: string;
}

