import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Package, Plus, Power, PowerOff } from 'lucide-react';
import { useNavigate } from 'react-router';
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
import { Card, SplitLayout } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { ConfirmationDialog, Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { catalogService } from '../../services/catalogService';
import type { ProductVariantView, ProductView } from '../../types/catalog';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function ProductsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { companyId, hasPermission } = useActiveScope();

  const canCreate = hasPermission(PERMISSIONS.PRODUCT_CREATE);
  const canUpdate = hasPermission(PERMISSIONS.PRODUCT_UPDATE);

  const [activeTab, setActiveTab] = useState('products');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [createOpen, setCreateOpen] = useState(false);
  const [productName, setProductName] = useState('');
  const [productCategoryId, setProductCategoryId] = useState('');
  const [brand, setBrand] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [confirmTarget, setConfirmTarget] = useState<{
    product: ProductView;
    action: 'activate' | 'deactivate';
  } | null>(null);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newUnitName, setNewUnitName] = useState('');
  const [newUnitSymbol, setNewUnitSymbol] = useState('');
  const [newAttrName, setNewAttrName] = useState('');
  const [newAttrType, setNewAttrType] = useState('TEXT');

  const productsQuery = useQuery({
    queryKey: ['catalog', 'products', companyId, search, categoryId, statusFilter, page, size],
    queryFn: () =>
      catalogService.listProducts({
        search: search || undefined,
        categoryId: categoryId || undefined,
        status: statusFilter || undefined,
        page,
        size,
      }),
    enabled: Boolean(companyId),
  });

  const variantsQuery = useQuery({
    queryKey: ['catalog', 'variants', companyId, search, statusFilter, page, size],
    queryFn: () =>
      catalogService.listVariants({
        search: search || undefined,
        status: statusFilter || undefined,
        page,
        size,
      }),
    enabled: Boolean(companyId) && activeTab === 'variants',
  });

  const categoriesQuery = useQuery({
    queryKey: ['catalog', 'categories', companyId],
    queryFn: () => catalogService.listCategories(),
    enabled: Boolean(companyId),
  });

  const unitsQuery = useQuery({
    queryKey: ['catalog', 'uoms', companyId],
    queryFn: () => catalogService.listUnitsOfMeasure(),
    enabled: Boolean(companyId) && activeTab === 'setup',
  });

  const attributesQuery = useQuery({
    queryKey: ['catalog', 'attributes', companyId],
    queryFn: () => catalogService.listAttributes(),
    enabled: Boolean(companyId) && activeTab === 'setup',
  });

  const createProductMutation = useMutation({
    mutationFn: catalogService.createProduct,
    onSuccess: (created) => {
      pushToast({ tone: 'success', title: 'Product created', message: created.productName });
      setCreateOpen(false);
      setProductName('');
      setBrand('');
      setDescription('');
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'products', companyId] });
      navigate(`/products/${created.id}`);
    },
    onError: (err) => setFormError(normalizeApiError(err).message),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'activate' | 'deactivate' }) =>
      action === 'activate'
        ? catalogService.activateProduct(id)
        : catalogService.deactivateProduct(id),
    onSuccess: (updated) => {
      pushToast({
        tone: 'success',
        title: 'Product status updated',
        message: `${updated.productName} is now ${updated.status}.`,
      });
      setConfirmTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'products', companyId] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Status update failed', message: normalizeApiError(err).message }),
  });

  const createCategoryMutation = useMutation({
    mutationFn: catalogService.createCategory,
    onSuccess: () => {
      setNewCategoryName('');
      pushToast({ tone: 'success', title: 'Category created' });
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'categories', companyId] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Could not create category', message: normalizeApiError(err).message }),
  });

  const createUomMutation = useMutation({
    mutationFn: catalogService.createUnitOfMeasure,
    onSuccess: () => {
      setNewUnitName('');
      setNewUnitSymbol('');
      pushToast({ tone: 'success', title: 'Unit of measure created' });
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'uoms', companyId] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Could not create unit', message: normalizeApiError(err).message }),
  });

  const createAttributeMutation = useMutation({
    mutationFn: catalogService.createAttribute,
    onSuccess: () => {
      setNewAttrName('');
      pushToast({ tone: 'success', title: 'Product attribute created' });
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'attributes', companyId] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Could not create attribute', message: normalizeApiError(err).message }),
  });

  const productColumns: DataTableColumn<ProductView>[] = [
    {
      id: 'productName',
      header: 'Product',
      accessor: (row) => (
        <button
          type="button"
          onClick={() => navigate(`/products/${row.id}`)}
          className="text-left font-semibold text-brand hover:underline"
        >
          {row.productName}
        </button>
      ),
    },
    { id: 'category', header: 'Category', accessor: (row) => row.categoryName },
    { id: 'brand', header: 'Brand', accessor: (row) => row.brand ?? '—' },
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
            label: 'Details',
            onClick: () => navigate(`/products/${row.id}`),
          }}
          menuItems={
            canUpdate
              ? [
                  row.status === 'ACTIVE'
                    ? {
                        id: 'deactivate',
                        label: 'Deactivate Product',
                        icon: PowerOff,
                        tone: 'danger',
                        onSelect: () => setConfirmTarget({ product: row, action: 'deactivate' }),
                      }
                    : {
                        id: 'activate',
                        label: 'Activate Product',
                        icon: Power,
                        onSelect: () => setConfirmTarget({ product: row, action: 'activate' }),
                      },
                ]
              : undefined
          }
        />
      ),
    },
  ];

  const variantColumns: DataTableColumn<ProductVariantView>[] = [
    {
      id: 'sku',
      header: 'SKU',
      accessor: (row) => <IdentifierChip value={row.sku} />,
    },
    {
      id: 'variant',
      header: 'Variant & Product',
      accessor: (row) => (
        <button
          type="button"
          onClick={() => navigate(`/products/${row.productId}`)}
          className="text-left hover:underline"
        >
          <span className="block font-semibold text-ink">{row.variantName}</span>
          <span className="block text-xs text-ink-muted">{row.productName}</span>
        </button>
      ),
    },
    { id: 'uom', header: 'UoM', accessor: (row) => row.unitSymbol },
    {
      id: 'price',
      header: 'Selling Price',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.sellingPrice} currency={row.currency} />,
    },
    {
      id: 'tracking',
      header: 'Tracking',
      accessor: (row) => {
        const cfg = row.trackingConfiguration;
        const labels: string[] = [];
        if (cfg?.serialTrackingEnabled) labels.push('Serial');
        if (cfg?.batchTrackingEnabled) labels.push('Batch');
        if (cfg?.expiryTrackingEnabled) labels.push('Expiry');
        if (labels.length === 0) labels.push('Quantity');
        return (
          <div className="flex flex-wrap gap-1">
            {labels.map((label) => (
              <StatusBadge key={label} size="sm" label={label} tone="info" />
            ))}
          </div>
        );
      },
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

  const activeChips = [
    ...(search
      ? [{ id: 'search', label: `Search: ${search}`, onRemove: () => setSearch('') }]
      : []),
    ...(categoryId
      ? [{ id: 'category', label: 'Category filtered', onRemove: () => setCategoryId('') }]
      : []),
    ...(statusFilter
      ? [{ id: 'status', label: `Status: ${statusFilter}`, onRemove: () => setStatusFilter('') }]
      : []),
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Products & Variants"
        subtitle="Manage conceptual parent products, stockable SKU variants, tracking rules, and catalog setup"
        breadcrumbs={[
          { label: 'Overview', to: '/' },
          { label: 'Products & Variants' },
        ]}
        className="mb-0"
        actions={
          canCreate ? (
            <Button
              leadingIcon={Plus}
              onClick={() => {
                setProductCategoryId(categoriesQuery.data?.[0]?.id ?? '');
                setFormError(null);
                setCreateOpen(true);
              }}
            >
              Create Product
            </Button>
          ) : undefined
        }
      />

      <Tabs
        activeId={activeTab}
        onChange={(tab) => {
          setActiveTab(tab);
          setPage(0);
        }}
        items={[
          {
            id: 'products',
            label: 'Products',
            count: productsQuery.data?.totalElements,
            content: (
              <>
                <FilterBar
                  searchSlot={
                    <SearchInput
                      placeholder="Search product name or brand..."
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
                        aria-label="Filter by category"
                        value={categoryId}
                        onChange={(e) => {
                          setCategoryId(e.target.value);
                          setPage(0);
                        }}
                        options={[
                          { value: '', label: 'All Categories' },
                          ...(categoriesQuery.data ?? []).map((c) => ({
                            value: c.id,
                            label: c.categoryName,
                          })),
                        ]}
                      />
                      <Select
                        aria-label="Filter by status"
                        value={statusFilter}
                        onChange={(e) => {
                          setStatusFilter(e.target.value);
                          setPage(0);
                        }}
                        options={[
                          { value: '', label: 'All Statuses' },
                          { value: 'ACTIVE', label: 'ACTIVE' },
                          { value: 'INACTIVE', label: 'INACTIVE' },
                        ]}
                      />
                    </>
                  }
                  activeChips={activeChips}
                  onClearAll={() => {
                    setSearch('');
                    setCategoryId('');
                    setStatusFilter('');
                    setPage(0);
                  }}
                />

                {productsQuery.isError ? (
                  <Alert
                    tone="error"
                    title="Could not load products"
                    description={normalizeApiError(productsQuery.error).message}
                    action={
                      <Button size="sm" variant="outline" onClick={() => void productsQuery.refetch()}>
                        Retry
                      </Button>
                    }
                  />
                ) : (
                  <>
                    <DataTable
                      data={productsQuery.data?.items ?? []}
                      columns={productColumns}
                      getRowKey={(row) => row.id}
                      isLoading={productsQuery.isLoading}
                      emptyState={{
                        icon: Package,
                        title: 'No products found',
                        description: canCreate
                          ? 'Create a parent product to add stockable SKU variants.'
                          : 'No catalog products matched the active filters.',
                      }}
                    />
                    {productsQuery.data && productsQuery.data.totalElements > 0 && (
                      <Pagination
                        page={productsQuery.data.page}
                        size={productsQuery.data.size}
                        totalElements={productsQuery.data.totalElements}
                        totalPages={productsQuery.data.totalPages}
                        onPageChange={setPage}
                        onSizeChange={(next) => {
                          setSize(next);
                          setPage(0);
                        }}
                      />
                    )}
                  </>
                )}
              </>
            ),
          },
          {
            id: 'variants',
            label: 'SKUs & Variants',
            count: variantsQuery.data?.totalElements,
            content: (
              <>
                <FilterBar
                  searchSlot={
                    <SearchInput
                      placeholder="Search SKU, barcode, or variant..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(0);
                      }}
                      onClear={() => setSearch('')}
                    />
                  }
                />
                {variantsQuery.isError ? (
                  <Alert
                    tone="error"
                    title="Could not load variants"
                    description={normalizeApiError(variantsQuery.error).message}
                  />
                ) : (
                  <>
                    <DataTable
                      data={variantsQuery.data?.items ?? []}
                      columns={variantColumns}
                      getRowKey={(row) => row.id}
                      density="compact"
                      isLoading={variantsQuery.isLoading}
                      emptyState={{
                        icon: Layers,
                        title: 'No variants found',
                        description: 'Open any product detail page to create SKUs and tracking rules.',
                      }}
                    />
                    {variantsQuery.data && variantsQuery.data.totalElements > 0 && (
                      <Pagination
                        page={variantsQuery.data.page}
                        size={variantsQuery.data.size}
                        totalElements={variantsQuery.data.totalElements}
                        totalPages={variantsQuery.data.totalPages}
                        onPageChange={setPage}
                        onSizeChange={setSize}
                      />
                    )}
                  </>
                )}
              </>
            ),
          },
          {
            id: 'setup',
            label: 'Catalog Setup',
            content: (
              <SplitLayout
                main={
                  <div className="flex flex-col gap-5">
                    <Card>
                      <h2 className="text-base font-semibold text-ink">Categories</h2>
                      <ul className="mt-3 divide-y divide-line-subtle list-none p-0 m-0">
                        {(categoriesQuery.data ?? []).map((cat) => (
                          <li key={cat.id} className="flex items-center justify-between py-2 text-sm">
                            <span>{cat.categoryName}</span>
                            <StatusBadge label={cat.status} tone="success" size="sm" />
                          </li>
                        ))}
                      </ul>
                      {canCreate && (
                        <form
                          className="mt-4 flex gap-2"
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (newCategoryName.trim()) {
                              createCategoryMutation.mutate({ categoryName: newCategoryName.trim() });
                            }
                          }}
                        >
                          <TextInput
                            placeholder="New category name..."
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                          />
                          <Button type="submit" isLoading={createCategoryMutation.isPending}>
                            Add
                          </Button>
                        </form>
                      )}
                    </Card>

                    <Card>
                      <h2 className="text-base font-semibold text-ink">Product Attributes</h2>
                      <ul className="mt-3 divide-y divide-line-subtle list-none p-0 m-0">
                        {(attributesQuery.data ?? []).map((attr) => (
                          <li key={attr.id} className="flex items-center justify-between py-2 text-sm">
                            <span>{attr.attributeName}</span>
                            <StatusBadge label={attr.attributeType} tone="neutral" size="sm" />
                          </li>
                        ))}
                      </ul>
                      {canCreate && (
                        <form
                          className="mt-4 flex flex-wrap gap-2"
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (newAttrName.trim()) {
                              createAttributeMutation.mutate({
                                attributeName: newAttrName.trim(),
                                attributeType: newAttrType,
                              });
                            }
                          }}
                        >
                          <TextInput
                            placeholder="Attribute name..."
                            value={newAttrName}
                            onChange={(e) => setNewAttrName(e.target.value)}
                          />
                          <Select
                            aria-label="Attribute type"
                            value={newAttrType}
                            onChange={(e) => setNewAttrType(e.target.value)}
                            options={[
                              { value: 'TEXT', label: 'TEXT' },
                              { value: 'NUMBER', label: 'NUMBER' },
                              { value: 'BOOLEAN', label: 'BOOLEAN' },
                            ]}
                          />
                          <Button type="submit" isLoading={createAttributeMutation.isPending}>
                            Add
                          </Button>
                        </form>
                      )}
                    </Card>
                  </div>
                }
                aside={
                  <Card>
                    <h2 className="text-base font-semibold text-ink">Units of Measure</h2>
                    <ul className="mt-3 divide-y divide-line-subtle list-none p-0 m-0">
                      {(unitsQuery.data ?? []).map((unit) => (
                        <li key={unit.id} className="flex items-center justify-between py-2 text-sm">
                          <span>{unit.unitName}</span>
                          <IdentifierChip value={unit.unitSymbol} />
                        </li>
                      ))}
                    </ul>
                    {canCreate && (
                      <form
                        className="mt-4 flex flex-col gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (newUnitName.trim() && newUnitSymbol.trim()) {
                            createUomMutation.mutate({
                              unitName: newUnitName.trim(),
                              unitSymbol: newUnitSymbol.trim(),
                            });
                          }
                        }}
                      >
                        <TextInput
                          placeholder="Unit name (e.g. Piece)"
                          value={newUnitName}
                          onChange={(e) => setNewUnitName(e.target.value)}
                        />
                        <TextInput
                          variant="code"
                          placeholder="Symbol (e.g. PCS)"
                          value={newUnitSymbol}
                          onChange={(e) => setNewUnitSymbol(e.target.value)}
                        />
                        <Button type="submit" isLoading={createUomMutation.isPending}>
                          Add Unit
                        </Button>
                      </form>
                    )}
                  </Card>
                }
              />
            ),
          },
        ]}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        isLoading={createProductMutation.isPending}
        title="Create Product"
        description="Register a parent catalog product before adding SKU variants."
        footer={
          <>
            <Button variant="outline" disabled={createProductMutation.isPending} onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-product-form"
              isLoading={createProductMutation.isPending}
              loadingText="Creating..."
            >
              Create Product
            </Button>
          </>
        }
      >
        <form
          id="create-product-form"
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!productCategoryId || !productName.trim()) {
              setFormError('Category and product name are required.');
              return;
            }
            createProductMutation.mutate({
              categoryId: productCategoryId,
              productName: productName.trim(),
              brand: brand.trim() || undefined,
              description: description.trim() || undefined,
            });
          }}
        >
          {formError && <Alert tone="error" title="Could not create product" description={formError} />}
          <FormField label="Category" required>
            <Select
              value={productCategoryId}
              onChange={(e) => setProductCategoryId(e.target.value)}
              options={[
                { value: '', label: 'Select category...' },
                ...(categoriesQuery.data ?? []).map((cat) => ({
                  value: cat.id,
                  label: cat.categoryName,
                })),
              ]}
            />
          </FormField>
          <FormField label="Product Name" required>
            <TextInput value={productName} onChange={(e) => setProductName(e.target.value)} />
          </FormField>
          <FormField label="Brand" optional>
            <TextInput value={brand} onChange={(e) => setBrand(e.target.value)} />
          </FormField>
          <FormField label="Description" optional>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </FormField>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title={
          confirmTarget?.action === 'deactivate' ? 'Deactivate Product' : 'Activate Product'
        }
        impactSummary={
          confirmTarget
            ? `${confirmTarget.action === 'deactivate' ? 'Deactivate' : 'Activate'} "${confirmTarget.product.productName}" in the company catalog?`
            : ''
        }
        variant={confirmTarget?.action === 'deactivate' ? 'warning' : 'primary'}
        confirmLabel={confirmTarget?.action === 'deactivate' ? 'Deactivate' : 'Activate'}
        isLoading={toggleStatusMutation.isPending}
        onConfirm={async () => {
          if (confirmTarget) {
            await toggleStatusMutation.mutateAsync({
              id: confirmTarget.product.id,
              action: confirmTarget.action,
            });
          }
        }}
      />
    </div>
  );
}
