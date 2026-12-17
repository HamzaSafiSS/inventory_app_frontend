import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, PlusCircle, Truck } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  DataTable,
  FilterBar,
  Pagination,
  type DataTableColumn,
} from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { MoneyDisplay } from '../../components/domain/MoneyDisplay';
import { EmptyState, ErrorState, InlineNotice } from '../../components/feedback';
import { Button } from '../../components/ui/Button';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { normalizeApiError } from '../../services/apiClient';
import { portalService } from '../../services/portalService';
import type { SalesOrderView } from '../../types/sales';
import { formatDate } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';
import { usePortalAuth } from '../authentication/PortalAuthContext';
import { buildLinkedScopeKey, resolvePortalErrorKind } from './portalUtils';

const ORDER_STATUS_OPTIONS = [
  { value: '', label: 'All statuses (current page)' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PENDING_CONFIRMATION', label: 'Pending Confirmation' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'PARTIALLY_DISPATCHED', label: 'Partially Dispatched' },
  { value: 'DISPATCHED', label: 'Dispatched' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'EXPIRED', label: 'Expired' },
];

const SORT_OPTIONS = [
  { value: 'createdAt,desc', label: 'Newest first' },
  { value: 'createdAt,asc', label: 'Oldest first' },
  { value: 'orderNumber,asc', label: 'Order # (A–Z)' },
  { value: 'orderNumber,desc', label: 'Order # (Z–A)' },
  { value: 'status,asc', label: 'Status (A–Z)' },
];

export function PortalOrdersPage() {
  const navigate = useNavigate();
  const { account, linkedCompanies } = usePortalAuth();

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [sort, setSort] = useState('createdAt,desc');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sellerFilter, setSellerFilter] = useState('');
  const activeSellerFilter =
    sellerFilter && linkedCompanies.some((c) => c.companyId === sellerFilter) ? sellerFilter : '';
  const linkedScopeKey = buildLinkedScopeKey(linkedCompanies);

  const ordersQuery = useQuery({
    queryKey: ['portal', 'orders', 'list', account?.id, linkedScopeKey, page, size, sort],
    queryFn: () => portalService.listPortalOrders({ page, size, sort }),
    enabled: Boolean(account?.id),
  });

  const companyNameById = useMemo(
    () => new Map(linkedCompanies.map((c) => [c.companyId, c.companyName])),
    [linkedCompanies]
  );

  const rawItems = useMemo(() => ordersQuery.data?.items ?? [], [ordersQuery.data]);
  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rawItems.filter((item) => {
      if (activeSellerFilter && item.companyId !== activeSellerFilter) return false;
      if (statusFilter && item.status !== statusFilter) return false;
      if (!query) return true;
      const sellerName = companyNameById.get(item.companyId)?.toLowerCase() ?? '';
      return (
        item.orderNumber.toLowerCase().includes(query) ||
        item.customerNameSnapshot.toLowerCase().includes(query) ||
        sellerName.includes(query)
      );
    });
  }, [rawItems, search, activeSellerFilter, statusFilter, companyNameById]);

  const totalElements = ordersQuery.data?.totalElements ?? 0;
  const totalPages = Math.max(1, ordersQuery.data?.totalPages ?? 1);

  const columns: DataTableColumn<SalesOrderView>[] = [
    {
      id: 'orderNumber',
      header: 'Order #',
      pinned: true,
      accessor: (row) => (
        <Link to={`/portal/orders/${row.id}`} className="hover:underline">
          <IdentifierChip value={row.orderNumber} />
        </Link>
      ),
    },
    {
      id: 'customer',
      header: 'Seller / Customer',
      accessor: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-ink">
            {companyNameById.get(row.companyId) ?? row.customerNameSnapshot}
          </span>
          <span className="text-xs text-ink-muted">{row.customerNameSnapshot}</span>
        </div>
      ),
    },
    {
      id: 'createdAt',
      header: 'Placed',
      accessor: (row) => formatDate(row.createdAt),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const badge = getStatusBadgeMeta(row.status);
        return <StatusBadge label={badge.label} tone={badge.tone} />;
      },
    },
    {
      id: 'totalPayable',
      header: 'Total Payable',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.totalPayableAmount} currency={row.currency} />,
    },
    {
      id: 'balance',
      header: 'Outstanding',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.outstandingBalance} currency={row.currency} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      accessor: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate(`/portal/orders/${row.id}`)}
          >
            Details
          </Button>
          <Button
            size="sm"
            variant="secondary"
            leadingIcon={Truck}
            onClick={() => navigate(`/portal/orders/${row.id}/tracking`)}
          >
            Track
          </Button>
        </div>
      ),
    },
  ];

  const activeChips = [
    ...(search.trim()
      ? [{ id: 'search', label: `Search: ${search.trim()}`, onRemove: () => setSearch('') }]
      : []),
    ...(activeSellerFilter
      ? [
          {
            id: 'seller',
            label: `Seller: ${companyNameById.get(activeSellerFilter) ?? activeSellerFilter}`,
            onRemove: () => setSellerFilter(''),
          },
        ]
      : []),
    ...(statusFilter
      ? [
          {
            id: 'status',
            label: `Status: ${statusFilter.replace(/_/g, ' ')}`,
            onRemove: () => setStatusFilter(''),
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="My Orders"
        subtitle="Track your order history, payment balances, and delivery progress."
        breadcrumbs={[
          { label: 'Overview', to: '/portal' },
          { label: 'My Orders' },
        ]}
        actions={
          linkedCompanies.length > 0 ? (
            <Button leadingIcon={PlusCircle} onClick={() => navigate('/portal/orders/new')}>
              Place Order
            </Button>
          ) : undefined
        }
      />

      {ordersQuery.isError ? (
        <ErrorState
          kind={resolvePortalErrorKind(ordersQuery.error)}
          title={
            normalizeApiError(ordersQuery.error).status === 403
              ? 'Access Restricted'
              : 'Could not load your orders'
          }
          description={normalizeApiError(ordersQuery.error).message}
          correlationId={normalizeApiError(ordersQuery.error).correlationId}
          onRetry={() => void ordersQuery.refetch()}
        />
      ) : (
        <>
          <FilterBar
            searchSlot={
              <SearchInput
                aria-label="Search orders on current page"
                placeholder="Search current page by order # or customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClear={() => setSearch('')}
              />
            }
            filtersSlot={
              <>
                {linkedCompanies.length > 1 && (
                  <Select
                    aria-label="Filter by seller company"
                    value={activeSellerFilter}
                    options={[
                      { value: '', label: 'All linked sellers (current page)' },
                      ...linkedCompanies.map((c) => ({
                        value: c.companyId,
                        label: c.companyName,
                      })),
                    ]}
                    onChange={(e) => setSellerFilter(e.target.value)}
                  />
                )}
                <Select
                  aria-label="Filter by order status"
                  value={statusFilter}
                  options={ORDER_STATUS_OPTIONS}
                  onChange={(e) => setStatusFilter(e.target.value)}
                />
                <Select
                  aria-label="Sort orders"
                  value={sort}
                  options={SORT_OPTIONS}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(0);
                  }}
                />
              </>
            }
            activeChips={activeChips}
            onClearAll={() => {
              setSearch('');
              setSellerFilter('');
              setStatusFilter('');
            }}
          />

          {(search.trim() || statusFilter || activeSellerFilter) && totalPages > 1 && (
            <InlineNotice tone="info">
              Search, seller, and status filters apply to the currently loaded page ({rawItems.length} orders).
            </InlineNotice>
          )}

          {!ordersQuery.isLoading && rawItems.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No orders placed yet"
              description="When you place an order through the portal, it will appear here with status updates and tracking."
              action={
                linkedCompanies.length > 0 ? (
                  <Button leadingIcon={PlusCircle} onClick={() => navigate('/portal/orders/new')}>
                    Place Order
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <DataTable
              data={filteredItems}
              columns={columns}
              getRowKey={(row) => row.id}
              isLoading={ordersQuery.isLoading}
              emptyState={{
                icon: ClipboardList,
                title: 'No matching orders on this page',
                description: 'Try clearing your current search or status filter.',
              }}
              mobileCardMapper={(row) => {
                const badge = getStatusBadgeMeta(row.status);
                return {
                  key: row.id,
                  title: <IdentifierChip value={row.orderNumber} />,
                  subtitle: `${companyNameById.get(row.companyId) ?? row.customerNameSnapshot} · ${formatDate(row.createdAt)}`,
                  status: <StatusBadge label={badge.label} tone={badge.tone} />,
                  metrics: [
                    {
                      label: 'Total Payable',
                      value: <MoneyDisplay amount={row.totalPayableAmount} currency={row.currency} />,
                      numeric: true,
                    },
                    {
                      label: 'Outstanding',
                      value: <MoneyDisplay amount={row.outstandingBalance} currency={row.currency} />,
                      numeric: true,
                    },
                  ],
                  actions: (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/portal/orders/${row.id}`)}
                      >
                        View Details
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        leadingIcon={Truck}
                        onClick={() => navigate(`/portal/orders/${row.id}/tracking`)}
                      >
                        Track Delivery
                      </Button>
                    </>
                  ),
                };
              }}
            />
          )}

          <Pagination
            page={page}
            size={size}
            totalElements={totalElements}
            totalPages={totalPages}
            onPageChange={setPage}
            onSizeChange={(next) => {
              setSize(next);
              setPage(0);
            }}
          />
        </>
      )}
    </div>
  );
}
