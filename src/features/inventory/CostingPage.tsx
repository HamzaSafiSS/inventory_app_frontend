import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, FilterBar, Pagination, type DataTableColumn } from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { MoneyDisplay } from '../../components/domain/MoneyDisplay';
import { Alert } from '../../components/feedback';
import { Tabs } from '../../components/navigation/Tabs';
import { Select } from '../../components/ui/Select';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { inventoryService } from '../../services/inventoryService';
import type { CostLayerView, CostTransactionView } from '../../types/inventory';
import { formatDateTime, formatQuantity } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function CostingPage() {
  const { companyId, warehouses, effectiveWarehouseId, isZeroScopeRestricted } = useActiveScope();
  const [tab, setTab] = useState('layers');
  const [warehouseFilter, setWarehouseFilter] = useState(effectiveWarehouseId ?? '');
  const [page, setPage] = useState(0);

  const validWarehouseFilter =
    warehouseFilter && warehouses.some((w) => w.id === warehouseFilter) ? warehouseFilter : '';
  const activeWh = validWarehouseFilter || effectiveWarehouseId || undefined;

  const layersQuery = useQuery({
    queryKey: ['costing', 'layers', companyId, activeWh, page],
    queryFn: () => inventoryService.listCostLayers({ warehouseId: activeWh, page, size: 20 }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted && tab === 'layers',
  });

  const txQuery = useQuery({
    queryKey: ['costing', 'transactions', companyId, activeWh, page],
    queryFn: () =>
      inventoryService.listCostTransactions({ warehouseId: activeWh, page, size: 20 }),
    enabled: Boolean(companyId) && !isZeroScopeRestricted && tab === 'transactions',
  });

  const layerColumns: DataTableColumn<CostLayerView>[] = [
    {
      id: 'source',
      header: 'Source',
      accessor: (row) => (
        <div className="flex flex-col gap-0.5">
          <StatusBadge label={row.sourceType} tone="info" size="sm" />
          {row.sourceReferenceCode && <IdentifierChip value={row.sourceReferenceCode} />}
        </div>
      ),
    },
    {
      id: 'unitCost',
      header: 'Unit Cost',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.unitCost} currency={row.currency} />,
    },
    {
      id: 'qty',
      header: 'Remaining / Initial',
      align: 'right',
      numeric: true,
      accessor: (row) =>
        `${formatQuantity(row.remainingQuantity)} / ${formatQuantity(row.initialQuantity)}`,
    },
    {
      id: 'acquiredAt',
      header: 'Acquired At',
      accessor: (row) => <span className="text-xs tabular-nums">{formatDateTime(row.acquiredAt)}</span>,
    },
    {
      id: 'lineage',
      header: 'Origin Layer',
      accessor: (row) =>
        row.originCostLayerId ? (
          <IdentifierChip value={row.originCostLayerId.slice(0, 8)} />
        ) : (
          'Original'
        ),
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

  const txColumns: DataTableColumn<CostTransactionView>[] = [
    {
      id: 'occurredAt',
      header: 'Occurred At',
      accessor: (row) => <span className="text-xs tabular-nums">{formatDateTime(row.occurredAt)}</span>,
    },
    {
      id: 'type',
      header: 'Transaction Type',
      accessor: (row) => <StatusBadge label={row.transactionType} tone="neutral" size="sm" />,
    },
    {
      id: 'qty',
      header: 'Quantity',
      align: 'right',
      numeric: true,
      accessor: (row) => formatQuantity(row.quantity),
    },
    {
      id: 'unitCost',
      header: 'Unit Cost',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.unitCost} currency={row.currency} />,
    },
    {
      id: 'totalCost',
      header: 'Total Cost',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.totalCost} currency={row.currency} />,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="FIFO Inventory Costing"
        subtitle="Per-warehouse FIFO cost layers, origin transfer lineage, and append-only COGS transactions (INVENTORY_COST_VIEW)"
        breadcrumbs={[
          { label: 'Overview', to: '/' },
          { label: 'FIFO Costing' },
        ]}
        className="mb-0"
      />

      {isZeroScopeRestricted ? (
        <Alert
          tone="warning"
          title="No assigned warehouse scope"
          description="FIFO cost layers require authorized warehouse access."
        />
      ) : (
        <>
          <FilterBar
            filtersSlot={
              <Select
                aria-label="Filter costing by warehouse"
                value={validWarehouseFilter}
                onChange={(e) => {
                  setWarehouseFilter(e.target.value);
                  setPage(0);
                }}
                options={[
                  { value: '', label: 'All Authorized Warehouses' },
                  ...warehouses.map((w) => ({
                    value: w.id,
                    label: `${w.warehouseName} (${w.warehouseCode})`,
                  })),
                ]}
              />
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
                id: 'layers',
                label: 'FIFO Cost Layers',
                content: layersQuery.isError ? (
                  <Alert
                    tone="error"
                    title="Costing restricted or unavailable"
                    description={normalizeApiError(layersQuery.error).message}
                  />
                ) : (
                  <>
                    <DataTable
                      data={layersQuery.data?.items ?? []}
                      columns={layerColumns}
                      getRowKey={(row) => row.id}
                      density="compact"
                      isLoading={layersQuery.isLoading}
                      emptyState={{
                        icon: TrendingUp,
                        title: 'No FIFO cost layers found',
                        description: 'Cost layers are created upon goods receipts and priced adjustments.',
                      }}
                    />
                    {layersQuery.data && layersQuery.data.totalElements > 0 && (
                      <Pagination
                        page={layersQuery.data.page}
                        size={layersQuery.data.size}
                        totalElements={layersQuery.data.totalElements}
                        totalPages={layersQuery.data.totalPages}
                        onPageChange={setPage}
                      />
                    )}
                  </>
                ),
              },
              {
                id: 'transactions',
                label: 'Cost Transactions',
                content: (
                  <DataTable
                    data={txQuery.data?.items ?? []}
                    columns={txColumns}
                    getRowKey={(row) => row.id}
                    density="compact"
                    isLoading={txQuery.isLoading}
                  />
                ),
              },
            ]}
          />
        </>
      )}
    </div>
  );
}

