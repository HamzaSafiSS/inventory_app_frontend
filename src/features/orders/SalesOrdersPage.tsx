import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCw, ShoppingCart } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  DataTable,
  FilterBar,
  Pagination,
  RowActions,
  type DataTableColumn,
} from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { MoneyDisplay } from '../../components/domain/MoneyDisplay';
import { Alert, useToast } from '../../components/feedback';
import { ContentContainer } from '../../components/layout';
import { Button } from '../../components/ui/Button';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { salesService } from '../../services/salesService';
import type { SalesOrderView } from '../../types/sales';
import { formatDateTime } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function SalesOrdersPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { companyId, effectiveWarehouseId, hasPermission } = useActiveScope();

  const canCreateOrder = hasPermission(PERMISSIONS.ORDER_CREATE);
  const canConfirmOrder = hasPermission(PERMISSIONS.ORDER_CONFIRM);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list', companyId, effectiveWarehouseId, statusFilter, sourceFilter, search, page, size],
    queryFn: () =>
      salesService.listOrders({
        warehouseId: effectiveWarehouseId,
        status: statusFilter || undefined,
        orderSource: sourceFilter || undefined,
        search: search || undefined,
        page,
        size,
      }),
    enabled: Boolean(companyId),
  });

  const expireMutation = useMutation({
    mutationFn: salesService.expireStaleOrders,
    onSuccess: (count) => {
      pushToast({ tone: 'success', title: `Expired ${count} stale orders` });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Expire failed', message: normalizeApiError(err).message }),
  });

  const columns: DataTableColumn<SalesOrderView>[] = [
    {
      id: 'orderNumber',
      header: 'Order #',
      accessor: (row) => (
        <Link to={`/orders/${row.id}`} className="font-medium text-brand hover:underline">
          <IdentifierChip value={row.orderNumber} />
        </Link>
      ),
    },
    { id: 'source', header: 'Channel', accessor: (row) => <StatusBadge label={row.orderSource} tone="neutral" size="sm" /> },
    { id: 'customer', header: 'Customer', accessor: (row) => row.customerNameSnapshot },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
    {
      id: 'total',
      header: 'Total',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.totalPayableAmount} currency={row.currency} />,
    },
    {
      id: 'outstanding',
      header: 'Outstanding',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.outstandingBalance} currency={row.currency} />,
    },
    {
      id: 'createdAt',
      header: 'Created',
      accessor: (row) => <span className="text-xs tabular-nums">{formatDateTime(row.createdAt)}</span>,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      accessor: (row) => (
        <RowActions
          primaryAction={{
            label: 'View',
            onClick: () => navigate(`/orders/${row.id}`),
          }}
        />
      ),
    },
  ];

  return (
    <ContentContainer variant="workspace">
      <PageHeader
        title="Sales Orders"
        subtitle="Manage multi-channel customer orders, full-quantity reservations, and pre-dispatch cancellations"
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Sales Orders' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            {canConfirmOrder && (
              <Button
                variant="outline"
                leadingIcon={RefreshCw}
                isLoading={expireMutation.isPending}
                onClick={() => expireMutation.mutate()}
              >
                Expire Stale Reservations
              </Button>
            )}
            {canCreateOrder && (
              <Button leadingIcon={Plus} onClick={() => navigate('/orders/new')}>
                New Sales Order
              </Button>
            )}
          </div>
        }
      />

      <FilterBar
        searchSlot={
          <SearchInput
            placeholder="Search order # or customer..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            onClear={() => setSearch('')}
          />
        }
        filtersSlot={
          <>
            <Select
              aria-label="Filter order status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'DRAFT', label: 'DRAFT' },
                { value: 'PENDING_CONFIRMATION', label: 'PENDING_CONFIRMATION' },
                { value: 'CONFIRMED', label: 'CONFIRMED' },
                { value: 'DISPATCHED', label: 'DISPATCHED' },
                { value: 'DELIVERED', label: 'DELIVERED' },
                { value: 'CANCELLED', label: 'CANCELLED' },
                { value: 'EXPIRED', label: 'EXPIRED' },
              ]}
            />
            <Select
              aria-label="Filter channel"
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value);
                setPage(0);
              }}
              options={[
                { value: '', label: 'All Channels' },
                { value: 'INTERNAL_STAFF', label: 'INTERNAL_STAFF' },
                { value: 'CASHIER', label: 'CASHIER' },
                { value: 'CUSTOMER_PORTAL', label: 'CUSTOMER_PORTAL' },
                { value: 'EXTERNAL_INTEGRATION', label: 'EXTERNAL_INTEGRATION' },
              ]}
            />
          </>
        }
      />

      {ordersQuery.isError ? (
        <Alert
          tone="error"
          title="Could not load sales orders"
          description={normalizeApiError(ordersQuery.error).message}
        />
      ) : (
        <>
          <DataTable
            data={ordersQuery.data?.items ?? []}
            columns={columns}
            getRowKey={(row) => row.id}
            isLoading={ordersQuery.isLoading}
            emptyState={{
              icon: ShoppingCart,
              title: 'No sales orders found',
              description: canCreateOrder
                ? 'Create a staff or external order with atomic warehouse allocation.'
                : 'No sales orders match your current filters.',
            }}
          />
          {ordersQuery.data && ordersQuery.data.totalElements > 0 && (
            <Pagination
              page={ordersQuery.data.page}
              size={ordersQuery.data.size}
              totalElements={ordersQuery.data.totalElements}
              totalPages={ordersQuery.data.totalPages}
              onPageChange={setPage}
              onSizeChange={setSize}
            />
          )}
        </>
      )}
    </ContentContainer>
  );
}
