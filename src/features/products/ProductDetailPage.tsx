import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Settings2, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, InfoList, type DataTableColumn } from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { MoneyDisplay } from '../../components/domain/MoneyDisplay';
import { Alert, ErrorState, Skeleton, useToast } from '../../components/feedback';
import { Card, SectionHeader } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { CurrencyInput } from '../../components/ui/CurrencyInput';
import { FileUpload } from '../../components/ui/FileUpload';
import { FormField } from '../../components/ui/FormField';
import { IconButton } from '../../components/ui/IconButton';
import { Select } from '../../components/ui/Select';
import { Switch } from '../../components/ui/Switch';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { catalogService } from '../../services/catalogService';
import type { ProductVariantView } from '../../types/catalog';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function ProductDetailPage() {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { companyId, hasPermission, hasAnyPermission } = useActiveScope();

  const canCreate = hasPermission(PERMISSIONS.PRODUCT_CREATE);
  const canUpdate = hasPermission(PERMISSIONS.PRODUCT_UPDATE);
  const canAddImage = hasAnyPermission([PERMISSIONS.PRODUCT_CREATE, PERMISSIONS.PRODUCT_UPDATE]);

  const [tab, setTab] = useState('variants');
  const [addVariantOpen, setAddVariantOpen] = useState(false);
  const [sku, setSku] = useState('');
  const [variantName, setVariantName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [sellingPrice, setSellingPrice] = useState('0');
  const [uomId, setUomId] = useState('');
  const [serialTracked, setSerialTracked] = useState(false);
  const [batchTracked, setBatchTracked] = useState(false);
  const [expiryTracked, setExpiryTracked] = useState(false);
  const [variantError, setVariantError] = useState<string | null>(null);

  const [trackingTarget, setTrackingTarget] = useState<ProductVariantView | null>(null);
  const [editSerial, setEditSerial] = useState(false);
  const [editBatch, setEditBatch] = useState(false);
  const [editExpiry, setEditExpiry] = useState(false);

  const [imageUrl, setImageUrl] = useState('');
  const [imageType, setImageType] = useState('PRIMARY');
  const [imageAlt, setImageAlt] = useState('');

  const productQuery = useQuery({
    queryKey: ['catalog', 'product', companyId, productId],
    queryFn: () => catalogService.getProduct(productId!),
    enabled: Boolean(companyId) && Boolean(productId),
  });

  const uomsQuery = useQuery({
    queryKey: ['catalog', 'uoms', companyId],
    queryFn: () => catalogService.listUnitsOfMeasure(),
    enabled: Boolean(companyId),
  });

  const createVariantMutation = useMutation({
    mutationFn: (payload: Parameters<typeof catalogService.createVariant>[1]) =>
      catalogService.createVariant(productId!, payload),
    onSuccess: (created) => {
      pushToast({ tone: 'success', title: 'Variant created', message: created.sku });
      setAddVariantOpen(false);
      setSku('');
      setVariantName('');
      setBarcode('');
      setSellingPrice('0');
      setVariantError(null);
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'product', companyId, productId] });
    },
    onError: (err) => setVariantError(normalizeApiError(err).message),
  });

  const updateTrackingMutation = useMutation({
    mutationFn: ({
      variantId,
      serial,
      batch,
      expiry,
    }: {
      variantId: string;
      serial: boolean;
      batch: boolean;
      expiry: boolean;
    }) =>
      catalogService.updateTrackingConfiguration(variantId, {
        quantityTrackingEnabled: true,
        serialTrackingEnabled: serial,
        batchTrackingEnabled: batch,
        expiryTrackingEnabled: expiry,
      }),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Tracking rules updated' });
      setTrackingTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'product', companyId, productId] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Update failed', message: normalizeApiError(err).message }),
  });

  const addImageMutation = useMutation({
    mutationFn: (payload: { imageUrl: string; imageType: string; altText?: string }) =>
      catalogService.addProductImage(productId!, payload),
    onSuccess: () => {
      setImageUrl('');
      setImageAlt('');
      pushToast({ tone: 'success', title: 'Product image URL saved' });
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'product', companyId, productId] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Image error', message: normalizeApiError(err).message }),
  });

  const deleteImageMutation = useMutation({
    mutationFn: (imageId: string) => catalogService.deleteProductImage(productId!, imageId),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Image removed' });
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'product', companyId, productId] });
    },
  });

  if (productQuery.isLoading) {
    return <Skeleton variant="card" rows={2} />;
  }

  if (productQuery.isError || !productQuery.data) {
    return (
      <ErrorState
        kind="not-found"
        headingAs="h1"
        title="Product not available"
        description={
          productQuery.error ? normalizeApiError(productQuery.error).message : 'Product not found.'
        }
        action={
          <Button variant="outline" onClick={() => navigate('/products')}>
            Back to Products
          </Button>
        }
      />
    );
  }

  const product = productQuery.data;
  const statusMeta = getStatusBadgeMeta(product.status);

  const variantColumns: DataTableColumn<ProductVariantView>[] = [
    { id: 'sku', header: 'SKU', accessor: (row) => <IdentifierChip value={row.sku} /> },
    { id: 'name', header: 'Variant Name', accessor: (row) => row.variantName },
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
      header: 'Tracking Rules',
      accessor: (row) => {
        const cfg = row.trackingConfiguration;
        return (
          <div className="flex flex-wrap gap-1">
            <StatusBadge size="sm" label="Qty" tone="neutral" />
            {cfg?.serialTrackingEnabled && <StatusBadge size="sm" label="Serial" tone="info" />}
            {cfg?.batchTrackingEnabled && <StatusBadge size="sm" label="Batch" tone="info" />}
            {cfg?.expiryTrackingEnabled && <StatusBadge size="sm" label="Expiry" tone="warning" />}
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
    ...(canUpdate
      ? [
          {
            id: 'actions',
            header: 'Tracking Config',
            align: 'right' as const,
            accessor: (row: ProductVariantView) => (
              <Button
                size="sm"
                variant="outline"
                leadingIcon={Settings2}
                onClick={() => {
                  setTrackingTarget(row);
                  setEditSerial(Boolean(row.trackingConfiguration?.serialTrackingEnabled));
                  setEditBatch(Boolean(row.trackingConfiguration?.batchTrackingEnabled));
                  setEditExpiry(Boolean(row.trackingConfiguration?.expiryTrackingEnabled));
                }}
              >
                Config
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={product.productName}
        subtitle={product.description ?? 'Company-scoped parent product record'}
        breadcrumbs={[
          { label: 'Overview', to: '/' },
          { label: 'Products & Variants', to: '/products' },
          { label: product.productName },
        ]}
        badge={<StatusBadge label={statusMeta.label} tone={statusMeta.tone} />}
        className="mb-0"
        actions={
          canCreate ? (
            <Button
              leadingIcon={Plus}
              onClick={() => {
                setUomId(uomsQuery.data?.[0]?.id ?? '');
                setVariantError(null);
                setAddVariantOpen(true);
              }}
            >
              Add Variant
            </Button>
          ) : undefined
        }
      />

      <Card className="mb-6">
        <InfoList
          columns={3}
          items={[
            { label: 'Category', value: product.categoryName },
            { label: 'Brand', value: product.brand ?? '—' },
            { label: 'Active Variants', value: String(product.variants.length), numeric: true },
          ]}
        />
      </Card>

      <Tabs
        activeId={tab}
        onChange={setTab}
        items={[
          {
            id: 'variants',
            label: 'Stockable Variants',
            count: product.variants.length,
            content: (
              <DataTable
                data={product.variants}
                columns={variantColumns}
                getRowKey={(row) => row.id}
                emptyState={{
                  title: 'No SKU variants yet',
                  description: 'Add a variant to track stock and pricing for this product.',
                }}
              />
            ),
          },
          {
            id: 'images',
            label: 'Product Images',
            count: product.images.length,
            content: (
              <div className="flex flex-col gap-5">
                {canAddImage && (
                  <Card>
                    <SectionHeader
                      title="Attach Image URL Reference"
                      subtitle="Version 1.0 uses URL/reference strings rather than binary uploads (GAP-10)."
                    />
                    <form
                      className="flex flex-col gap-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!imageUrl.trim()) return;
                        addImageMutation.mutate({
                          imageUrl: imageUrl.trim(),
                          imageType,
                          altText: imageAlt.trim() || undefined,
                        });
                      }}
                    >
                      <FormField
                        label="Product Image URL"
                        helperText="Enter an HTTPS image reference URL."
                      >
                        <FileUpload
                          value={imageUrl}
                          onChange={setImageUrl}
                          placeholder="https://cdn.example.com/products/thinkpad-x1.png"
                        />
                      </FormField>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <FormField label="Image Type">
                          <Select
                            value={imageType}
                            onChange={(e) => setImageType(e.target.value)}
                            options={[
                              { value: 'PRIMARY', label: 'PRIMARY' },
                              { value: 'GALLERY', label: 'GALLERY' },
                              { value: 'THUMBNAIL', label: 'THUMBNAIL' },
                            ]}
                          />
                        </FormField>
                        <FormField label="Alt Text" optional>
                          <TextInput value={imageAlt} onChange={(e) => setImageAlt(e.target.value)} />
                        </FormField>
                      </div>
                      <div className="flex justify-end">
                        <Button type="submit" isLoading={addImageMutation.isPending}>
                          Add Image Reference
                        </Button>
                      </div>
                    </form>
                  </Card>
                )}

                <Card>
                  <SectionHeader title="Attached Image References" count={product.images.length} />
                  {product.images.length === 0 ? (
                    <p className="text-sm text-ink-muted">No product image references attached.</p>
                  ) : (
                    <ul className="divide-y divide-line-subtle list-none p-0 m-0">
                      {product.images.map((img) => (
                        <li key={img.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs text-ink">{img.imageUrl}</p>
                            <p className="text-xs text-ink-muted">
                              {img.imageType} {img.altText ? `· ${img.altText}` : ''}
                            </p>
                          </div>
                          {canUpdate && (
                            <IconButton
                              icon={Trash2}
                              size="sm"
                              variant="ghost"
                              aria-label="Remove product image"
                              onClick={() => deleteImageMutation.mutate(img.id)}
                            />
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={addVariantOpen}
        onClose={() => setAddVariantOpen(false)}
        isLoading={createVariantMutation.isPending}
        title="Add Stockable Variant"
        footer={
          <>
            <Button variant="outline" disabled={createVariantMutation.isPending} onClick={() => setAddVariantOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="add-variant-form"
              isLoading={createVariantMutation.isPending}
            >
              Save Variant
            </Button>
          </>
        }
      >
        <form
          id="add-variant-form"
          className="flex flex-col gap-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!sku.trim() || !variantName.trim() || !uomId) {
              setVariantError('SKU, variant name, and unit of measure are required.');
              return;
            }
            createVariantMutation.mutate({
              sku: sku.trim(),
              variantName: variantName.trim(),
              barcode: barcode.trim() || undefined,
              sellingPrice: Number(sellingPrice) || 0,
              unitOfMeasureId: uomId,
              trackingConfiguration: {
                quantityTrackingEnabled: true,
                serialTrackingEnabled: serialTracked,
                batchTrackingEnabled: batchTracked,
                expiryTrackingEnabled: expiryTracked,
              },
            });
          }}
        >
          {variantError && <Alert tone="error" title="Validation error" description={variantError} />}
          <FormField label="SKU (Company-Scoped)" required>
            <TextInput variant="code" value={sku} onChange={(e) => setSku(e.target.value)} />
          </FormField>
          <FormField label="Variant Name" required>
            <TextInput value={variantName} onChange={(e) => setVariantName(e.target.value)} />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Selling Price (ETB)" required>
              <CurrencyInput value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} />
            </FormField>
            <FormField label="Unit of Measure" required>
              <Select
                value={uomId}
                onChange={(e) => setUomId(e.target.value)}
                options={[
                  { value: '', label: 'Select UoM...' },
                  ...(uomsQuery.data ?? []).map((u) => ({
                    value: u.id,
                    label: `${u.unitName} (${u.unitSymbol})`,
                  })),
                ]}
              />
            </FormField>
          </div>
          <FormField label="Barcode" optional>
            <TextInput variant="code" value={barcode} onChange={(e) => setBarcode(e.target.value)} />
          </FormField>
          <div className="rounded-md border border-line-subtle bg-subtle/60 p-3 flex flex-col gap-2">
            <span className="text-xs font-semibold text-ink">Inventory Tracking Options</span>
            <Switch
              label="Serial-Number Tracked"
              checked={serialTracked}
              onCheckedChange={setSerialTracked}
            />
            <Switch
              label="Batch / Lot Tracked"
              checked={batchTracked}
              onCheckedChange={setBatchTracked}
            />
            <Switch
              label="Expiry-Date Tracked"
              checked={expiryTracked}
              onCheckedChange={setExpiryTracked}
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(trackingTarget)}
        onClose={() => setTrackingTarget(null)}
        isLoading={updateTrackingMutation.isPending}
        title={`Tracking Config · ${trackingTarget?.sku ?? ''}`}
        footer={
          <>
            <Button variant="outline" disabled={updateTrackingMutation.isPending} onClick={() => setTrackingTarget(null)}>
              Cancel
            </Button>
            <Button
              isLoading={updateTrackingMutation.isPending}
              onClick={() => {
                if (trackingTarget) {
                  updateTrackingMutation.mutate({
                    variantId: trackingTarget.id,
                    serial: editSerial,
                    batch: editBatch,
                    expiry: editExpiry,
                  });
                }
              }}
            >
              Save Tracking Config
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Switch
            label="Quantity Tracking (Default Required)"
            checked
            disabled
            onCheckedChange={() => {}}
          />
          <Switch
            label="Serial-Number Tracked"
            checked={editSerial}
            onCheckedChange={setEditSerial}
          />
          <Switch
            label="Batch / Lot Tracked"
            checked={editBatch}
            onCheckedChange={setEditBatch}
          />
          <Switch
            label="Expiry-Date Tracked"
            checked={editExpiry}
            onCheckedChange={setEditExpiry}
          />
        </div>
      </Modal>
    </div>
  );
}
