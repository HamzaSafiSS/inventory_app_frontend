import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardList, PackageCheck, Plus, Send, XCircle } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  DataTable,
  FilterBar,
  InfoList,
  Pagination,
  RowActions,
  Timeline,
  type DataTableColumn,
} from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { MoneyDisplay } from '../../components/domain/MoneyDisplay';
import { Alert, InlineNotice, useToast } from '../../components/feedback';
import { Card, SplitLayout } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { ConfirmationDialog, Drawer, Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { Combobox } from '../../components/ui/Combobox';
import { CurrencyInput } from '../../components/ui/CurrencyInput';
import { FormField } from '../../components/ui/FormField';
import { NumberInput } from '../../components/ui/NumberInput';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { catalogService } from '../../services/catalogService';
import { procurementService } from '../../services/procurementService';
import { supplierService } from '../../services/supplierService';
import type { PurchaseOrderView, PurchaseRequestView } from '../../types/procurement';
import { formatDate, formatDateTime, formatQuantity } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function PurchaseOrdersPage() {
  const { poId } = useParams<{ poId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const {
    user,
    companyId,
    warehouses,
    effectiveWarehouseId,
    isZeroScopeRestricted,
    hasPermission,
  } = useActiveScope();

  const canCreatePo = hasPermission(PERMISSIONS.PURCHASE_ORDER_CREATE);
  const canApprovePo = hasPermission(PERMISSIONS.PURCHASE_ORDER_APPROVE);
  const canReceive = hasPermission(PERMISSIONS.GOODS_RECEIPT_CREATE);

  const [tab, setTab] = useState('orders');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [poNumber, setPoNumber] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [warehouseId, setWarehouseId] = useState(effectiveWarehouseId ?? '');
  const [expectedDate, setExpectedDate] = useState('');
  const [lineVariantId, setLineVariantId] = useState('');
  const [lineQty, setLineQty] = useState('1');
  const [linePrice, setLinePrice] = useState('0');
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedPoId, setSelectedPoId] = useState<string | null>(poId ?? null);
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);

  const ordersQuery = useQuery({
    queryKey: ['procurement', 'orders', companyId, effectiveWarehouseId, statusFilter, search, page],
    queryFn: () =>
      procurementService.listPurchaseOrders({
        warehouseId: effectiveWarehouseId,
        status: statusFilter || undefined,
        search: search || undefined,
        page,
        size: 20,
      }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted,
  });

  const requestsQuery = useQuery({
    queryKey: ['procurement', 'requests', companyId, effectiveWarehouseId, search, page],
    queryFn: () =>
      procurementService.listPurchaseRequests({
        warehouseId: effectiveWarehouseId,
        search: search || undefined,
        page,
        size: 20,
      }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted && tab === 'requests',
  });

  const detailQuery = useQuery({
    queryKey: ['procurement', 'order-detail', companyId, selectedPoId],
    queryFn: () => procurementService.getPurchaseOrder(selectedPoId!),
    enabled: Boolean(companyId) && Boolean(selectedPoId),
  });

  const suppliersQuery = useQuery({
    queryKey: ['suppliers', 'lookup', companyId],
    queryFn: () => supplierService.listSuppliers({ status: 'ACTIVE', size: 100 }),
    enabled: Boolean(companyId) && hasPermission(PERMISSIONS.SUPPLIER_VIEW),
  });

  const variantsQuery = useQuery({
    queryKey: ['catalog', 'variants-po', companyId],
    queryFn: () => catalogService.listVariants({ status: 'ACTIVE', size: 200 }),
    enabled: Boolean(companyId) && hasPermission(PERMISSIONS.PRODUCT_VIEW),
  });

  const createPoMutation = useMutation({
    mutationFn: procurementService.createPurchaseOrder,
    onSuccess: (created) => {
      pushToast({ tone: 'success', title: 'Purchase Order created', message: created.poNumber });
      setCreateOpen(false);
      setPoNumber('');
      setFormError(null);
      setSelectedPoId(created.id);
      void queryClient.invalidateQueries({ queryKey: ['procurement', 'orders'] });
    },
    onError: (err) => setFormError(normalizeApiError(err).message),
  });

  const poActionMutation = useMutation({
    mutationFn: ({
      id,
      action,
      reasonOrNotes,
    }: {
      id: string;
      action: 'submit' | 'approve' | 'reject' | 'cancel';
      reasonOrNotes?: string;
    }) => {
      if (action === 'submit') return procurementService.submitPurchaseOrder(id, reasonOrNotes);
      if (action === 'approve') return procurementService.approvePurchaseOrder(id, reasonOrNotes);
      if (action === 'reject')
        return procurementService.rejectPurchaseOrder(id, reasonOrNotes ?? 'Rejected');
      return procurementService.cancelPurchaseOrder(id, reasonOrNotes);
    },
    onSuccess: (updated) => {
      pushToast({
        tone: 'success',
        title: `PO ${updated.status}`,
        message: updated.poNumber,
      });
      setRejectTargetId(null);
      setCancelTargetId(null);
      void queryClient.invalidateQueries({ queryKey: ['procurement'] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'PO action failed', message: normalizeApiError(err).message }),
  });

  const poColumns: DataTableColumn<PurchaseOrderView>[] = [
    {
      id: 'poNumber',
      header: 'PO #',
      accessor: (row) => (
        <button
          type="button"
          onClick={() => setSelectedPoId(row.id)}
          className="font-medium text-brand hover:underline"
        >
          <IdentifierChip value={row.poNumber} />
        </button>
      ),
    },
    { id: 'supplier', header: 'Supplier', accessor: (row) => row.supplierNameSnapshot },
    {
      id: 'expectedDate',
      header: 'Expected Delivery',
      accessor: (row) => (row.expectedDeliveryDate ? formatDate(row.expectedDeliveryDate) : '—'),
    },
    {
      id: 'total',
      header: 'Total',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.totalAmount} currency={row.currency} />,
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      accessor: (row) => (
        <RowActions
          primaryAction={{
            label: 'View',
            onClick: () => setSelectedPoId(row.id),
          }}
        />
      ),
    },
  ];

  const prColumns: DataTableColumn<PurchaseRequestView>[] = [
    { id: 'reqNumber', header: 'Request #', accessor: (row) => <IdentifierChip value={row.requestNumber} /> },
    { id: 'title', header: 'Title', accessor: (row) => row.title },
    {
      id: 'neededBy',
      header: 'Needed By',
      accessor: (row) => (row.neededByDate ? formatDate(row.neededByDate) : '—'),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
  ];

  const detail = detailQuery.data;
  const isCreator = Boolean(detail && user && detail.createdByUserId === user.id);
  const activeWarehouseId =
    warehouseId && warehouses.some((w) => w.id === warehouseId)
      ? warehouseId
      : (effectiveWarehouseId ?? warehouses[0]?.id ?? '');

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Procurement & Purchase Orders"
        subtitle="Manage supplier purchase orders, approval workflows, and purchase requests"
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Purchase Orders' }]}
        className="mb-0"
        actions={
          canCreatePo ? (
            <Button
              leadingIcon={Plus}
              disabled={isZeroScopeRestricted}
              onClick={() => {
                setWarehouseId(effectiveWarehouseId ?? warehouses[0]?.id ?? '');
                setFormError(null);
                setCreateOpen(true);
              }}
            >
              New Purchase Order
            </Button>
          ) : undefined
        }
      />

      <FilterBar
        searchSlot={
          <SearchInput
            placeholder="Search PO number or supplier..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            onClear={() => setSearch('')}
          />
        }
        filtersSlot={
          tab === 'orders' ? (
            <Select
              aria-label="Filter PO status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
              options={[
                { value: '', label: 'All PO Statuses' },
                { value: 'DRAFT', label: 'DRAFT' },
                { value: 'PENDING_APPROVAL', label: 'PENDING_APPROVAL' },
                { value: 'APPROVED', label: 'APPROVED' },
                { value: 'PARTIALLY_RECEIVED', label: 'PARTIALLY_RECEIVED' },
                { value: 'RECEIVED', label: 'RECEIVED' },
                { value: 'REJECTED', label: 'REJECTED' },
                { value: 'CANCELLED', label: 'CANCELLED' },
              ]}
            />
          ) : undefined
        }
      />

      <Tabs
        activeId={tab}
        onChange={(next) => {
          setTab(next);
          setPage(0);
        }}
        items={[
          {
            id: 'orders',
            label: 'Purchase Orders',
            count: ordersQuery.data?.totalElements,
            content: ordersQuery.isError ? (
              <Alert
                tone="error"
                title="Could not load purchase orders"
                description={normalizeApiError(ordersQuery.error).message}
              />
            ) : (
              <>
                <DataTable
                  data={ordersQuery.data?.items ?? []}
                  columns={poColumns}
                  getRowKey={(row) => row.id}
                  isLoading={ordersQuery.isLoading}
                  emptyState={{
                    icon: ClipboardList,
                    title: 'No purchase orders found',
                    description: 'Draft a purchase order for an approved supplier and warehouse.',
                  }}
                />
                {ordersQuery.data && ordersQuery.data.totalElements > 0 && (
                  <Pagination
                    page={ordersQuery.data.page}
                    size={ordersQuery.data.size}
                    totalElements={ordersQuery.data.totalElements}
                    totalPages={ordersQuery.data.totalPages}
                    onPageChange={setPage}
                  />
                )}
              </>
            ),
          },
          {
            id: 'requests',
            label: 'Purchase Requests',
            count: requestsQuery.data?.totalElements,
            content: (
              <DataTable
                data={requestsQuery.data?.items ?? []}
                columns={prColumns}
                getRowKey={(row) => row.id}
                isLoading={requestsQuery.isLoading}
              />
            ),
          },
        ]}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        isLoading={createPoMutation.isPending}
        title="Create Draft Purchase Order"
        size="lg"
        footer={
          <>
            <Button variant="outline" disabled={createPoMutation.isPending} onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="po-create-form" isLoading={createPoMutation.isPending}>
              Save Draft PO
            </Button>
          </>
        }
      >
        <form
          id="po-create-form"
          className="flex flex-col gap-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!poNumber.trim() || !supplierId || !activeWarehouseId || !lineVariantId) {
              setFormError('PO number, supplier, destination warehouse, and variant line are required.');
              return;
            }
            createPoMutation.mutate({
              poNumber: poNumber.trim(),
              supplierId,
              warehouseId: activeWarehouseId,
              expectedDeliveryDate: expectedDate || undefined,
              items: [
                {
                  productVariantId: lineVariantId,
                  orderedQuantity: Number(lineQty) || 1,
                  unitPrice: Number(linePrice) || 0,
                },
              ],
            });
          }}
        >
          {formError && <Alert tone="error" title="Validation error" description={formError} />}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="PO Number" required>
              <TextInput
                variant="code"
                placeholder="PO-2026-001"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
              />
            </FormField>
            <FormField label="Expected Delivery" optional>
              <TextInput
                type="date"
                value={expectedDate}
                onChange={(e) => setExpectedDate(e.target.value)}
              />
            </FormField>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Supplier" required>
              <Combobox
                value={supplierId}
                onChange={setSupplierId}
                options={(suppliersQuery.data?.items ?? []).map((s) => ({
                  value: s.id,
                  label: s.supplierName,
                }))}
              />
            </FormField>
            <FormField label="Destination Warehouse" required>
              <Select
                value={activeWarehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                options={[
                  { value: '', label: 'Select warehouse...' },
                  ...warehouses.map((w) => ({
                    value: w.id,
                    label: `${w.warehouseName} (${w.warehouseCode})`,
                  })),
                ]}
              />
            </FormField>
          </div>
          <FormField label="Line Variant (SKU)" required>
            <Combobox
              value={lineVariantId}
              onChange={setLineVariantId}
              options={(variantsQuery.data?.items ?? []).map((v) => ({
                value: v.id,
                label: `${v.sku} — ${v.variantName}`,
              }))}
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Ordered Quantity" required>
              <NumberInput min={0.0001} value={lineQty} onChange={(e) => setLineQty(e.target.value)} />
            </FormField>
            <FormField label="Unit Cost (ETB)" required>
              <CurrencyInput value={linePrice} onChange={(e) => setLinePrice(e.target.value)} />
            </FormField>
          </div>
        </form>
      </Modal>

      <Drawer
        open={Boolean(selectedPoId)}
        onClose={() => {
          setSelectedPoId(null);
          if (poId) navigate('/procurement/orders');
        }}
        title={detail ? `PO · ${detail.poNumber}` : 'Purchase Order Detail'}
        size="lg"
        footer={
          detail && (
            <div className="flex flex-wrap gap-2">
              {(detail.status === 'DRAFT' || detail.status === 'PENDING_APPROVAL') && canCreatePo && (
                <>
                  {detail.status === 'DRAFT' && (
                    <Button
                      leadingIcon={Send}
                      isLoading={poActionMutation.isPending}
                      onClick={() => poActionMutation.mutate({ id: detail.id, action: 'submit' })}
                    >
                      Submit for Approval
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => setCancelTargetId(detail.id)}>
                    Cancel PO
                  </Button>
                </>
              )}
              {detail.status === 'PENDING_APPROVAL' && canApprovePo && (
                <>
                  <Button
                    leadingIcon={Check}
                    disabled={isCreator}
                    disabledReason={
                      isCreator ? 'Check company procurement policy: creator approval may be restricted' : undefined
                    }
                    isLoading={poActionMutation.isPending}
                    onClick={() => poActionMutation.mutate({ id: detail.id, action: 'approve' })}
                  >
                    Approve PO
                  </Button>
                  <Button
                    variant="destructive-outline"
                    leadingIcon={XCircle}
                    onClick={() => setRejectTargetId(detail.id)}
                  >
                    Reject
                  </Button>
                </>
              )}
              {(detail.status === 'APPROVED' || detail.status === 'PARTIALLY_RECEIVED') &&
                canReceive && (
                  <Button
                    leadingIcon={PackageCheck}
                    onClick={() => navigate(`/procurement/orders/${detail.id}/receive`)}
                  >
                    Receive Goods
                  </Button>
                )}
            </div>
          )
        }
      >
        {detail && (
          <SplitLayout
            main={
              <div className="flex flex-col gap-4">
                <Card>
                  <InfoList
                    columns={2}
                    items={[
                      { label: 'Supplier', value: detail.supplierNameSnapshot },
                      { label: 'Status', value: detail.status },
                      {
                        label: 'Subtotal',
                        value: <MoneyDisplay amount={detail.subtotalAmount} currency={detail.currency} />,
                      },
                      {
                        label: 'Total',
                        value: <MoneyDisplay amount={detail.totalAmount} currency={detail.currency} />,
                      },
                    ]}
                  />
                </Card>

                <Card>
                  <h3 className="text-sm font-semibold text-ink mb-2">Line Items</h3>
                  <ul className="divide-y divide-line-subtle list-none p-0 m-0 text-xs">
                    {detail.items.map((item) => (
                      <li key={item.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-semibold text-ink">{item.skuSnapshot}</span>
                          <span className="ml-2 text-ink-secondary">{item.variantNameSnapshot}</span>
                        </div>
                        <div className="tabular-nums text-ink-secondary">
                          Ord: {formatQuantity(item.orderedQuantity)} · Rcv:{' '}
                          {formatQuantity(item.receivedQuantity)} · Rem:{' '}
                          {formatQuantity(item.outstandingQuantity)} ·{' '}
                          <MoneyDisplay amount={item.lineTotal} currency={detail.currency} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            }
            aside={
              <div className="flex flex-col gap-4">
                <Card>
                  <h3 className="text-sm font-semibold text-ink mb-2">Approval History</h3>
                  {detail.approvalHistory.length === 0 ? (
                    <p className="text-xs text-ink-muted">No approval events recorded yet.</p>
                  ) : (
                    <Timeline
                      entries={detail.approvalHistory.map((h) => ({
                        id: h.id,
                        title: h.decision ?? h.action ?? 'EVENT',
                        timestamp: formatDateTime(h.occurredAt),
                        note: h.reason ?? h.notes ?? undefined,
                      }))}
                    />
                  )}
                </Card>
                {detail.receipts.length > 0 && (
                  <InlineNotice tone="info">
                    {detail.receipts.length} goods receipt(s) recorded against this order.
                  </InlineNotice>
                )}
              </div>
            }
          />
        )}
      </Drawer>

      <ConfirmationDialog
        open={Boolean(rejectTargetId)}
        onClose={() => setRejectTargetId(null)}
        title="Reject Purchase Order"
        impactSummary="Provide a mandatory reason for rejecting this purchase order."
        variant="destructive"
        requireReason
        confirmLabel="Reject PO"
        isLoading={poActionMutation.isPending}
        onConfirm={async (reason) => {
          if (rejectTargetId) {
            await poActionMutation.mutateAsync({
              id: rejectTargetId,
              action: 'reject',
              reasonOrNotes: reason ?? 'Rejected',
            });
          }
        }}
      />

      <ConfirmationDialog
        open={Boolean(cancelTargetId)}
        onClose={() => setCancelTargetId(null)}
        title="Cancel Purchase Order"
        impactSummary="Cancel this purchase order prior to any goods receipt?"
        variant="warning"
        confirmLabel="Cancel PO"
        isLoading={poActionMutation.isPending}
        onConfirm={async () => {
          if (cancelTargetId) {
            await poActionMutation.mutateAsync({
              id: cancelTargetId,
              action: 'cancel',
            });
          }
        }}
      />
    </div>
  );
}
