export interface FulfillmentView {
  id: string;
  companyId: string;
  fulfillmentNumber: string;
  salesOrderId: string;
  orderNumber: string;
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  reservationId: string | null;
  status: string;
  assignedToUserId: string | null;
  createdByUserId: string | null;
  readyForDispatchByUserId: string | null;
  readyForDispatchAt: string | null;
  dispatchedAt: string | null;
  completedAt: string | null;
  failureReason: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PickingTaskItemView {
  id: string;
  pickingTaskId: string;
  orderItemId: string;
  productVariantId: string;
  skuSnapshot: string;
  binLocation: string | null;
  requestedQuantity: number;
  pickedQuantity: number;
  packedQuantity: number;
  shortageQuantity: number;
  dispatchedQuantity: number;
  pickingStatus: string;
  pickedBatchId: string | null;
  pickedBatchNumber: string | null;
  pickedSerials: string[] | null;
  discrepancyReason: string | null;
  inventoryMovementId: string | null;
}

export interface PickingTaskView {
  id: string;
  fulfillmentId: string;
  assignedToUserId: string | null;
  pickingStatus: string;
  startedByUserId: string | null;
  startedAt: string | null;
  completedByUserId: string | null;
  completedAt: string | null;
  verifiedByUserId: string | null;
  verifiedAt: string | null;
  notes: string | null;
  items: PickingTaskItemView[];
}

export interface PackingRecordView {
  id: string;
  fulfillmentId: string;
  packageReference: string | null;
  packageDescription: string | null;
  packageWeight: number | null;
  weightUnit: string | null;
  packingStatus: string;
  packedByUserId: string | null;
  verifiedByUserId: string | null;
  packedAt: string;
  discrepancyNotes: string | null;
}

export interface DispatchRecordView {
  id: string;
  fulfillmentId: string;
  dispatchNumber: string;
  dispatchStatus: string;
  dispatchedAt: string;
  dispatchedByUserId: string | null;
  totalDispatchedQuantity: number;
  carrierReference: string | null;
  notes: string | null;
}

export interface FulfillmentStatusHistoryView {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  reason: string | null;
  actorUserId: string | null;
  actorType: string | null;
  occurredAt: string;
}

export interface FulfillmentDetailView {
  fulfillment: FulfillmentView;
  pickingTask: PickingTaskView | null;
  packingRecords: PackingRecordView[];
  dispatchRecord: DispatchRecordView | null;
  statusHistory: FulfillmentStatusHistoryView[];
}

export interface DeliveryView {
  id: string;
  companyId: string;
  deliveryNumber: string;
  trackingNumber: string | null;
  salesOrderId: string;
  orderNumber: string;
  fulfillmentId: string;
  fulfillmentNumber: string;
  warehouseId: string;
  customerId: string;
  customerNameSnapshot: string;
  customerPhoneSnapshot: string | null;
  deliveryAddressSnapshot: string | null;
  deliveryStatus: string;
  assignedPersonnelMembershipId: string | null;
  scheduledAt: string | null;
  startedAt: string | null;
  deliveredAt: string | null;
  failedAt: string | null;
  failureReason: string | null;
  notes: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryAssignmentView {
  id: string;
  deliveryId: string;
  deliveryPersonnelMembershipId: string;
  assignmentStatus: string;
  assignedByUserId: string | null;
  assignedAt: string;
  endedAt: string | null;
  notes: string | null;
}

export interface DeliveryAttemptView {
  id: string;
  deliveryId: string;
  attemptNumber: number;
  attemptStatus: string;
  attemptedAt: string;
  personnelMembershipId: string | null;
  failureReason: string | null;
  notes: string | null;
  nextAttemptAt: string | null;
  recordedByUserId: string | null;
}

export interface ProofOfDeliveryView {
  id: string;
  deliveryId: string;
  receivedByName: string;
  signatureReference: string | null;
  photoReference: string | null;
  confirmationNotes: string | null;
  confirmedByUserId: string | null;
  confirmedAt: string;
}

export interface DeliveryStatusHistoryView {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  reason: string | null;
  notes: string | null;
  actorUserId: string | null;
  actorType: string | null;
  personnelMembershipId: string | null;
  occurredAt: string;
}

export interface DeliveryDetailView {
  delivery: DeliveryView;
  assignments: DeliveryAssignmentView[];
  attempts: DeliveryAttemptView[];
  proofOfDelivery: ProofOfDeliveryView | null;
  statusHistory: DeliveryStatusHistoryView[];
}

export interface NotificationView {
  id: string;
  notificationType: string;
  channel: string;
  subject: string;
  body: string;
  status: string;
  readAt: string | null;
  createdAt: string;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
}

export interface NotificationPreferenceItem {
  notificationType: string;
  channel: string;
  enabled: boolean;
  mandatory: boolean;
}

export interface NotificationPreferencesView {
  preferences: NotificationPreferenceItem[];
}

export interface AdminNotificationView {
  id: string;
  companyId: string;
  recipientType: string;
  recipientId: string;
  recipientMembershipId: string | null;
  channel: string;
  notificationType: string;
  subject: string;
  status: string;
  sentAt: string | null;
  deliveredAt: string | null;
  readAt: string | null;
  createdAt: string;
  deliveryAttempts: number;
  lastDeliveryError: string | null;
}

export interface AdminNotificationSummaryView {
  companyId: string;
  pendingCount: number;
  processingCount: number;
  sentCount: number;
  deliveredCount: number;
  readCount: number;
  failedCount: number;
  cancelledCount: number;
  deliveryAttemptsTotal: number;
  recentFailedDeliveryAttempts: number;
}

export interface BackgroundJobView {
  id: string;
  companyId: string | null;
  jobType: string;
  status: string;
  priority: number;
  scheduledAt: string | null;
  attemptCount: number;
  maxAttempts: number;
  lastError: string | null;
  idempotencyKey: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface BackgroundJobExecutionView {
  id: string;
  attemptNumber: number;
  outcome: string;
  errorMessage: string | null;
  workerId: string | null;
  startedAt: string;
  finishedAt: string | null;
  durationMs: number;
}

export interface BackgroundJobDetailView {
  job: BackgroundJobView;
  executions: BackgroundJobExecutionView[];
}

export interface OutboxEventView {
  id: string;
  companyId: string | null;
  aggregateType: string;
  aggregateId: string;
  eventType: string;
  status: string;
  attemptCount: number;
  nextAttemptAt: string | null;
  processedAt: string | null;
  lastError: string | null;
  lockedAt: string | null;
  createdAt: string;
}

export interface BackgroundMonitoringSummaryView {
  companyId: string | null;
  pendingJobs: number;
  scheduledJobs: number;
  processingJobs: number;
  retryPendingJobs: number;
  completedJobs: number;
  failedJobs: number;
  cancelledJobs: number;
  totalJobRetries: number;
  oldestPendingJobAt: string | null;
  oldestPendingJobAgeSeconds: number;
  longRunningProcessingJobs: number;
  pendingOutboxEvents: number;
  processingOutboxEvents: number;
  processedOutboxEvents: number;
  failedOutboxEvents: number;
  stuckProcessingOutboxEvents: number;
  oldestPendingOutboxAt: string | null;
  outboxDelaySeconds: number;
  schedulingEnabled: boolean;
  outboxWorkerEnabled: boolean;
  jobWorkerEnabled: boolean;
  outboxWorkerId: string | null;
  jobWorkerId: string | null;
}

