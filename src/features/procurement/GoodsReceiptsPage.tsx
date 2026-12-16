import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PackageCheck } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  DataTable,
  Pagination,
  type DataTableColumn,
} from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { Alert, InlineNotice, ProgressBar, Skeleton, useToast } from '../../components/feedback';
import { Card, ContentContainer } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { NumberInput } from '../../components/ui/NumberInput';
import { Textarea } from '../../components/ui/Textarea';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { procurementService } from '../../services/procurementService';
import type { GoodsReceiptView, ReceivablePurchaseOrderView } from '../../types/procurement';
import { formatDate, formatDateTime, formatQuantity } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

interface LineDraft {
  accepted: string;
  damaged: string;
  quarantined: string;
  rejected: string;
  shortDelivered: string;
  batchNumber: string;
  expiryDate: string;
  reason: string;
}

export function GoodsReceiptsPage() {
  const { poId } = useParams<{ poId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { companyId, effectiveWarehouseId, isZeroScopeRestricted, hasPermission } = useActiveScope();

  const canCreateReceipt = hasPermission(PERMISSIONS.GOODS_RECEIPT_CREATE);
  const [tab, setTab] = useState('receivable');
  const [page, setPage] = useState(0);

  const [receiptNumber, setReceiptNumber] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [notes, setNotes] = useState('');
  const [lineDrafts, setLineDrafts] = useState<Record<string, LineDraft>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const receivableQuery = useQuery({
    queryKey: ['procurement', 'receivable', companyId, effectiveWarehouseId, page],
    queryFn: () =>
      procurementService.listReceivableOrders({
        warehouseId: effectiveWarehouseId,
        page,
        size: 20,
      }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted && !poId,
  });

  const receiptsQuery = useQuery({
    queryKey: ['procurement', 'receipts', companyId, effectiveWarehouseId, page],
    queryFn: () =>
      procurementService.listReceipts({
        warehouseId: effectiveWarehouseId,
        page,
        size: 20,
      }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted && !poId && tab === 'history',
  });

  const targetPoQuery = useQuery({
    queryKey: ['procurement', 'receivable-detail', companyId, poId],
    queryFn: () => procurementService.getReceivableOrder(poId!),
    enabled: Boolean(companyId) && Boolean(poId),
  });

  const receiveMutation = useMutation({
    mutationFn: procurementService.createReceipt,
    onSuccess: (created) => {
      pushToast({
        tone: 'success',
        title: 'Goods receipt posted',
        message: `${created.receiptNumber} recorded in warehouse stock.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['procurement'] });
      void queryClient.invalidateQueries({ queryKey: ['inventory'] });
      navigate('/procurement/receipts');
    },
    onError: (err) => setFormError(normalizeApiError(err).message),
  });

  if (poId) {
    if (targetPoQuery.isLoading) {
      return (
        <ContentContainer variant="workspace">
          <Skeleton variant="card" rows={2} />
        </ContentContainer>
      );
    }

    if (targetPoQuery.isError || !targetPoQuery.data) {
      return (
        <ContentContainer variant="workspace">
          <Alert
            tone="error"
            title="Receivable order unavailable"
            description={
              targetPoQuery.error
                ? normalizeApiError(targetPoQuery.error).message
                : 'Purchase order not found or unauthorized.'
            }
          />
        </ContentContainer>
      );
    }

    const order = targetPoQuery.data;

    const getLineDraft = (itemId: string, outstanding: number): LineDraft =>
      lineDrafts[itemId] ?? {
        accepted: String(outstanding),
        damaged: '0',
        quarantined: '0',
        rejected: '0',
        shortDelivered: '0',
        batchNumber: '',
        expiryDate: '',
        reason: '',
      };

    const updateLine = (itemId: string, outstanding: number, patch: Partial<LineDraft>) => {
      const current = getLineDraft(itemId, outstanding);
      setLineDrafts((prev) => ({
        ...prev,
        [itemId]: { ...current, ...patch },
      }));
    };

    const handleReceiveSubmit = (event: React.FormEvent) => {
      event.preventDefault();
      if (!receiptNumber.trim()) {
        setFormError('Receipt number is required.');
        return;
      }
      setFormError(null);
      receiveMutation.mutate({
        receiptNumber: receiptNumber.trim(),
        purchaseOrderId: order.id,
        warehouseId: order.warehouseId,
        supplierDeliveryNote: deliveryNote.trim() || undefined,
        notes: notes.trim() || undefined,
        items: order.items
          .filter((item) => item.outstandingQuantity > 0)
          .map((item) => {
            const draft = getLineDraft(item.id, item.outstandingQuantity);
            return {
              purchaseOrderItemId: item.id,
              acceptedQuantity: Number(draft.accepted) || 0,
              damagedQuantity: Number(draft.damaged) || 0,
              quarantinedQuantity: Number(draft.quarantined) || 0,
              rejectedQuantity: Number(draft.rejected) || 0,
              shortDeliveredQuantity: Number(draft.shortDelivered) || 0,
              batchNumber: draft.batchNumber.trim() || undefined,
              expiryDate: draft.expiryDate || undefined,
              discrepancyReason: draft.reason.trim() || undefined,
            };
          }),
      });
    };

    return (
      <ContentContainer variant="workspace">
        <PageHeader
          title={`Receive Goods · ${order.poNumber}`}
          subtitle={`Supplier: ${order.supplierNameSnapshot} (Operational receiving view — commercial pricing omitted per GAP-11)`}
          breadcrumbs={[
            { label: 'Overview', to: '/' },
            { label: 'Goods Receipts', to: '/procurement/receipts' },
            { label: order.poNumber },
          ]}
          actions={
            canCreateReceipt ? (
              <Button
                type="submit"
                form="grn-submit-form"
                leadingIcon={PackageCheck}
                isLoading={receiveMutation.isPending}
              >
                Confirm Goods Receipt
              </Button>
            ) : undefined
          }
        />

        <InlineNotice tone="info" className="mb-5">
          Only <strong>Accepted</strong> quantities become available for sale; <strong>Damaged</strong> and{' '}
          <strong>Quarantined</strong> enter warehouse non-available pools with FIFO cost layers.
        </InlineNotice>

        <form id="grn-submit-form" onSubmit={handleReceiveSubmit} className="flex flex-col gap-5">
          {formError && <Alert tone="error" title="Receipt error" description={formError} />}
          <Card>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Receipt Number" required>
                <TextInput
                  variant="code"
                  placeholder="GRN-2026-001"
                  value={receiptNumber}
                  onChange={(e) => setReceiptNumber(e.target.value)}
                />
              </FormField>
              <FormField label="Supplier Delivery Note" optional>
                <TextInput
                  placeholder="DN-4410"
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                />
              </FormField>
              <FormField label="Destination Warehouse">
                <TextInput value={order.warehouseId} disabled />
              </FormField>
            </div>
            <FormField label="Receiving Notes" optional className="mt-3">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
            </FormField>
          </Card>

          {order.items.map((item) => {
            const draft = getLineDraft(item.id, item.outstandingQuantity);
            const pct =
              item.orderedQuantity > 0
                ? Math.round((item.receivedQuantity / item.orderedQuantity) * 100)
                : 0;
            return (
              <Card key={item.id}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div>
                    <IdentifierChip value={item.skuSnapshot} />
                    <span className="ml-2 text-sm font-semibold text-ink">
                      {item.productNameSnapshot} · {item.variantNameSnapshot}
                    </span>
                  </div>
                  <div className="text-xs text-ink-secondary tabular-nums">
                    Ordered: {formatQuantity(item.orderedQuantity)} · Received:{' '}
                    {formatQuantity(item.receivedQuantity)} · Remaining:{' '}
                    {formatQuantity(item.outstandingQuantity)}
                  </div>
                </div>
                <ProgressBar value={pct} className="mb-4" />

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <FormField label="Accepted">
                    <NumberInput
                      min={0}
                      value={draft.accepted}
                      onChange={(e) =>
                        updateLine(item.id, item.outstandingQuantity, { accepted: e.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="Damaged">
                    <NumberInput
                      min={0}
                      value={draft.damaged}
                      onChange={(e) =>
                        updateLine(item.id, item.outstandingQuantity, { damaged: e.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="Quarantined">
                    <NumberInput
                      min={0}
                      value={draft.quarantined}
                      onChange={(e) =>
                        updateLine(item.id, item.outstandingQuantity, {
                          quarantined: e.target.value,
                        })
                      }
                    />
                  </FormField>
                  <FormField label="Rejected">
                    <NumberInput
                      min={0}
                      value={draft.rejected}
                      onChange={(e) =>
                        updateLine(item.id, item.outstandingQuantity, { rejected: e.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="Short Delivered">
                    <NumberInput
                      min={0}
                      value={draft.shortDelivered}
                      onChange={(e) =>
                        updateLine(item.id, item.outstandingQuantity, {
                          shortDelivered: e.target.value,
                        })
                      }
                    />
                  </FormField>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <FormField label="Batch Number" optional>
                    <TextInput
                      variant="code"
                      value={draft.batchNumber}
                      onChange={(e) =>
                        updateLine(item.id, item.outstandingQuantity, { batchNumber: e.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="Expiry Date" optional>
                    <TextInput
                      type="date"
                      value={draft.expiryDate}
                      onChange={(e) =>
                        updateLine(item.id, item.outstandingQuantity, { expiryDate: e.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="Discrepancy Reason" optional>
                    <TextInput
                      value={draft.reason}
                      onChange={(e) =>
                        updateLine(item.id, item.outstandingQuantity, { reason: e.target.value })
                      }
                    />
                  </FormField>
                </div>
              </Card>
            );
          })}
        </form>
      </ContentContainer>
    );
  }

  const receivableColumns: DataTableColumn<ReceivablePurchaseOrderView>[] = [
    { id: 'poNumber', header: 'PO #', accessor: (row) => <IdentifierChip value={row.poNumber} /> },
    { id: 'supplier', header: 'Supplier', accessor: (row) => row.supplierNameSnapshot },
    {
      id: 'expected',
      header: 'Expected Delivery',
      accessor: (row) => (row.expectedDeliveryDate ? formatDate(row.expectedDeliveryDate) : '—'),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
    ...(canCreateReceipt
      ? [
          {
            id: 'actions',
            header: 'Receiving',
            align: 'right' as const,
            accessor: (row: ReceivablePurchaseOrderView) => (
              <Button
                size="sm"
                leadingIcon={PackageCheck}
                onClick={() => navigate(`/procurement/orders/${row.id}/receive`)}
              >
                Receive Goods
              </Button>
            ),
          },
        ]
      : []),
  ];

  const receiptColumns: DataTableColumn<GoodsReceiptView>[] = [
    {
      id: 'receiptNumber',
      header: 'Receipt #',
      accessor: (row) => <IdentifierChip value={row.receiptNumber} />,
    },
    {
      id: 'receivedAt',
      header: 'Received At',
      accessor: (row) => <span className="text-xs tabular-nums">{formatDateTime(row.receivedAt)}</span>,
    },
    { id: 'note', header: 'Delivery Note', accessor: (row) => row.supplierDeliveryNote ?? '—' },
    {
      id: 'status',
      header: 'Inspection',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.inspectionStatus);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
  ];

  return (
    <ContentContainer variant="workspace">
      <PageHeader
        title="Goods Receiving & Inspection"
        subtitle="Inspect inbound shipments against approved purchase orders without exposing commercial unit costs to warehouse staff (GAP-11)"
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Goods Receipts' }]}
      />

      {isZeroScopeRestricted ? (
        <Alert
          tone="warning"
          title="No assigned warehouse scope"
          description="Goods receiving requires an assigned warehouse scope."
        />
      ) : (
        <Tabs
          activeId={tab}
          onChange={(next) => {
            setTab(next);
            setPage(0);
          }}
          items={[
            {
              id: 'receivable',
              label: 'Awaiting Receipt (POs)',
              count: receivableQuery.data?.totalElements,
              content: (
                <>
                  <DataTable
                    data={receivableQuery.data?.items ?? []}
                    columns={receivableColumns}
                    getRowKey={(row) => row.id}
                    isLoading={receivableQuery.isLoading}
                    emptyState={{
                      icon: PackageCheck,
                      title: 'No purchase orders awaiting receipt',
                      description: 'Approved and partially received purchase orders appear here.',
                    }}
                  />
                  {receivableQuery.data && receivableQuery.data.totalElements > 0 && (
                    <Pagination
                      page={receivableQuery.data.page}
                      size={receivableQuery.data.size}
                      totalElements={receivableQuery.data.totalElements}
                      totalPages={receivableQuery.data.totalPages}
                      onPageChange={setPage}
                    />
                  )}
                </>
              ),
            },
            {
              id: 'history',
              label: 'Recorded Goods Receipts',
              count: receiptsQuery.data?.totalElements,
              content: (
                <DataTable
                  data={receiptsQuery.data?.items ?? []}
                  columns={receiptColumns}
                  getRowKey={(row) => row.id}
                  isLoading={receiptsQuery.isLoading}
                />
              ),
            },
          ]}
        />
      )}
    </ContentContainer>
  );
}
