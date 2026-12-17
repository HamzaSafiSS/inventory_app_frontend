import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { MoneyDisplay } from '../../components/domain/MoneyDisplay';
import { Alert, InlineNotice, useToast } from '../../components/feedback';
import { Card, DetailPanel, FormSection, SplitLayout } from '../../components/layout';
import { Button } from '../../components/ui/Button';
import { Combobox } from '../../components/ui/Combobox';
import { CurrencyInput } from '../../components/ui/CurrencyInput';
import { FormField } from '../../components/ui/FormField';
import { IconButton } from '../../components/ui/IconButton';
import { NumberInput } from '../../components/ui/NumberInput';
import { Select } from '../../components/ui/Select';
import { Switch } from '../../components/ui/Switch';
import { Textarea } from '../../components/ui/Textarea';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { catalogService } from '../../services/catalogService';
import { salesService } from '../../services/salesService';
import type { AllocationSuggestionView } from '../../types/sales';
import { formatQuantity } from '../../utils/formatters';

interface OrderLineDraft {
  key: string;
  productVariantId: string;
  warehouseId: string;
  quantity: string;
  unitPrice: string;
}

export function CreateSalesOrderPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { companyId, warehouses, effectiveWarehouseId, hasPermission } = useActiveScope();

  const canConfirm = hasPermission(PERMISSIONS.ORDER_CONFIRM);

  const [orderNumber, setOrderNumber] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [deliveryAddressId, setDeliveryAddressId] = useState('');
  const [orderSource, setOrderSource] = useState('INTERNAL_STAFF');
  const [externalSourceName, setExternalSourceName] = useState('');
  const [externalOrderRef, setExternalOrderRef] = useState('');
  const [primaryWarehouseId, setPrimaryWarehouseId] = useState(effectiveWarehouseId ?? '');
  const [shippingCharge, setShippingCharge] = useState('0');
  const [taxExempt, setTaxExempt] = useState(false);
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<OrderLineDraft[]>([
    {
      key: 'line-1',
      productVariantId: '',
      warehouseId: effectiveWarehouseId ?? '',
      quantity: '1',
      unitPrice: '0',
    },
  ]);
  const [suggestion, setSuggestion] = useState<AllocationSuggestionView | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const customersQuery = useQuery({
    queryKey: ['customers', 'lookup-order', companyId],
    queryFn: () => salesService.listCustomers({ status: 'ACTIVE', size: 100 }),
    enabled: Boolean(companyId) && hasPermission(PERMISSIONS.CUSTOMER_VIEW),
  });

  const customerDetailQuery = useQuery({
    queryKey: ['customers', 'addr-order', companyId, customerId],
    queryFn: () => salesService.getCustomerDetail(customerId),
    enabled: Boolean(companyId) && Boolean(customerId) && hasPermission(PERMISSIONS.CUSTOMER_VIEW),
  });

  const variantsQuery = useQuery({
    queryKey: ['catalog', 'variants-order', companyId],
    queryFn: () => catalogService.listVariants({ status: 'ACTIVE', size: 200 }),
    enabled: Boolean(companyId) && hasPermission(PERMISSIONS.PRODUCT_VIEW),
  });

  const variantMap = new Map((variantsQuery.data?.items ?? []).map((v) => [v.id, v]));

  const suggestMutation = useMutation({
    mutationFn: () =>
      salesService.suggestAllocations(
        lines
          .filter((l) => l.productVariantId)
          .map((l) => ({
            productVariantId: l.productVariantId,
            quantity: Number(l.quantity) || 1,
            preferredWarehouseId: l.warehouseId || primaryWarehouseId || undefined,
          }))
      ),
    onSuccess: (res) => {
      setSuggestion(res);
      pushToast({
        tone: res.allLinesFullySatisfiable ? 'success' : 'warning',
        title: res.allLinesFullySatisfiable
          ? 'Warehouse allocation covers 100% of items'
          : 'Stock shortfall detected across warehouses',
      });
    },
    onError: (err) => setFormError(normalizeApiError(err).message),
  });

  const createMutation = useMutation({
    mutationFn: (confirmImmediately: boolean) =>
      salesService.createOrder({
        orderNumber: orderNumber.trim(),
        orderSource,
        externalSourceName:
          orderSource === 'EXTERNAL_INTEGRATION' ? externalSourceName.trim() || undefined : undefined,
        externalOrderReference:
          orderSource === 'EXTERNAL_INTEGRATION' ? externalOrderRef.trim() || undefined : undefined,
        customerId,
        deliveryAddressId: deliveryAddressId || undefined,
        primaryWarehouseId: activePrimaryWarehouseId || undefined,
        shippingCharge: Number(shippingCharge) || 0,
        taxExempt,
        confirmImmediately,
        notes: notes.trim() || undefined,
        items: lines.map((l) => ({
          productVariantId: l.productVariantId,
          warehouseId: l.warehouseId || activePrimaryWarehouseId || undefined,
          quantity: Number(l.quantity) || 1,
          unitPrice: Number(l.unitPrice) || 0,
        })),
      }),
    onSuccess: (created) => {
      pushToast({
        tone: 'success',
        title: `Order ${created.status}`,
        message: created.orderNumber,
      });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: ['inventory'] });
      navigate(`/orders/${created.id}`);
    },
    onError: (err) => setFormError(normalizeApiError(err).message),
  });

  const activePrimaryWarehouseId =
    primaryWarehouseId && warehouses.some((w) => w.id === primaryWarehouseId)
      ? primaryWarehouseId
      : (effectiveWarehouseId ?? '');
  const subtotal = lines.reduce(
    (sum, line) => sum + (Number(line.quantity) || 0) * (Number(line.unitPrice) || 0),
    0
  );
  const totalPreview = subtotal + (Number(shippingCharge) || 0);

  const handleSubmit = (confirmImmediately: boolean) => {
    setFormError(null);
    if (!orderNumber.trim() || !customerId) {
      setFormError('Order number and customer are required.');
      return;
    }
    if (
      orderSource === 'EXTERNAL_INTEGRATION' &&
      (!externalSourceName.trim() || !externalOrderRef.trim())
    ) {
      setFormError('External source name and reference are required for EXTERNAL_INTEGRATION orders.');
      return;
    }
    if (lines.some((l) => !l.productVariantId || Number(l.quantity) <= 0)) {
      setFormError('Each order line requires a SKU variant and positive quantity.');
      return;
    }
    createMutation.mutate(confirmImmediately);
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="New Sales Order"
        subtitle="Create staff or external orders with full-quantity atomic warehouse reservation"
        breadcrumbs={[
          { label: 'Overview', to: '/' },
          { label: 'Sales Orders', to: '/orders' },
          { label: 'New Sales Order' },
        ]}
        className="mb-0"
      />

      <SplitLayout
        main={
          <div className="flex flex-col gap-5">
            {formError && <Alert tone="error" title="Order creation failed" description={formError} />}

            <FormSection title="1. Customer & Channel">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField label="Order Number" required>
                  <TextInput
                    variant="code"
                    placeholder="ORD-2026-001"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                  />
                </FormField>
                <FormField label="Order Source">
                  <Select
                    value={orderSource}
                    onChange={(e) => setOrderSource(e.target.value)}
                    options={[
                      { value: 'INTERNAL_STAFF', label: 'INTERNAL_STAFF' },
                      { value: 'CASHIER', label: 'CASHIER' },
                      { value: 'EXTERNAL_INTEGRATION', label: 'EXTERNAL_INTEGRATION' },
                    ]}
                  />
                </FormField>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField label="Customer" required>
                  <Combobox
                    value={customerId}
                    onChange={(val) => {
                      setCustomerId(val);
                      setDeliveryAddressId('');
                    }}
                    options={(customersQuery.data?.items ?? []).map((c) => ({
                      value: c.id,
                      label: c.customerName,
                    }))}
                  />
                </FormField>
                <FormField label="Delivery Address" optional>
                  <Select
                    value={deliveryAddressId}
                    onChange={(e) => setDeliveryAddressId(e.target.value)}
                    options={[
                      { value: '', label: 'Select saved address (optional)...' },
                      ...(customerDetailQuery.data?.addresses ?? []).map((a) => ({
                        value: a.id,
                        label: `${a.city}${a.street ? `, ${a.street}` : ''}`,
                      })),
                    ]}
                  />
                </FormField>
              </div>
              {orderSource === 'EXTERNAL_INTEGRATION' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField label="External Source Name">
                    <TextInput
                      placeholder="e.g. Storefront / Partner"
                      value={externalSourceName}
                      onChange={(e) => setExternalSourceName(e.target.value)}
                    />
                  </FormField>
                  <FormField label="External Order Reference">
                    <TextInput
                      variant="code"
                      value={externalOrderRef}
                      onChange={(e) => setExternalOrderRef(e.target.value)}
                    />
                  </FormField>
                </div>
              )}
              <FormField label="Primary Warehouse" optional>
                <Select
                  value={activePrimaryWarehouseId}
                  onChange={(e) => setPrimaryWarehouseId(e.target.value)}
                  options={[
                    { value: '', label: 'Select warehouse...' },
                    ...warehouses.map((w) => ({
                      value: w.id,
                      label: `${w.warehouseName} (${w.warehouseCode})`,
                    })),
                  ]}
                />
              </FormField>
            </FormSection>

            <FormSection title="2. Order Items & Warehouse Allocation">
              <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    leadingIcon={Sparkles}
                    isLoading={suggestMutation.isPending}
                    onClick={() => suggestMutation.mutate()}
                  >
                    Suggest Warehouse Split
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    leadingIcon={Plus}
                    onClick={() =>
                      setLines((prev) => [
                        ...prev,
                        {
                          key: `line-${prev.length + 1}-${Date.now()}`,
                          productVariantId: '',
                          warehouseId: primaryWarehouseId,
                          quantity: '1',
                          unitPrice: '0',
                        },
                      ])
                    }
                  >
                    Add Line
                  </Button>
              </div>
              {lines.map((line, index) => (
                <div
                  key={line.key}
                  className="grid grid-cols-1 gap-3 rounded-md border border-line-subtle p-3 md:grid-cols-12 items-end"
                >
                  <div className="md:col-span-4">
                    <FormField label={`Line ${index + 1} SKU Variant`} required>
                      <Combobox
                        value={line.productVariantId}
                        onChange={(variantId) => {
                          const v = variantMap.get(variantId);
                          setLines((prev) =>
                            prev.map((item) =>
                              item.key === line.key
                                ? {
                                    ...item,
                                    productVariantId: variantId,
                                    unitPrice: v ? String(v.sellingPrice) : item.unitPrice,
                                  }
                                : item
                            )
                          );
                        }}
                        options={(variantsQuery.data?.items ?? []).map((v) => ({
                          value: v.id,
                          label: `${v.sku} — ${v.variantName}`,
                        }))}
                      />
                    </FormField>
                  </div>
                  <div className="md:col-span-3">
                    <FormField label="Warehouse">
                      <Select
                        value={line.warehouseId}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((item) =>
                              item.key === line.key ? { ...item, warehouseId: e.target.value } : item
                            )
                          )
                        }
                        options={[
                          { value: '', label: 'Primary / Auto' },
                          ...warehouses.map((w) => ({ value: w.id, label: w.warehouseName })),
                        ]}
                      />
                    </FormField>
                  </div>
                  <div className="md:col-span-2">
                    <FormField label="Qty">
                      <NumberInput
                        min={0.0001}
                        value={line.quantity}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((item) =>
                              item.key === line.key ? { ...item, quantity: e.target.value } : item
                            )
                          )
                        }
                      />
                    </FormField>
                  </div>
                  <div className="md:col-span-3 flex items-end gap-1.5">
                    <FormField label="Price (ETB)" className="flex-1">
                      <CurrencyInput
                        value={line.unitPrice}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((item) =>
                              item.key === line.key ? { ...item, unitPrice: e.target.value } : item
                            )
                          )
                        }
                      />
                    </FormField>
                    {lines.length > 1 && (
                      <IconButton
                        icon={Trash2}
                        size="sm"
                        variant="ghost"
                        aria-label="Remove line"
                        onClick={() => setLines((prev) => prev.filter((item) => item.key !== line.key))}
                      />
                    )}
                  </div>
                </div>
              ))}

              {suggestion && (
                <Card className="bg-subtle/60">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-ink">
                      Warehouse Availability Suggestion
                    </span>
                    <StatusBadge
                      size="sm"
                      label={suggestion.allLinesFullySatisfiable ? '100% Satisfiable' : 'Shortfall'}
                      tone={suggestion.allLinesFullySatisfiable ? 'success' : 'danger'}
                    />
                  </div>
                  <ul className="space-y-1 text-xs text-ink-secondary list-none p-0 m-0">
                    {suggestion.lines.map((line) => (
                      <li key={line.productVariantId}>
                        Req {formatQuantity(line.requestedQuantity)} · Alloc{' '}
                        {formatQuantity(line.totalAllocatedQuantity)} (
                        {line.allocations
                          .map((a) => `${a.warehouseCode}: ${formatQuantity(a.allocatedQuantity)}`)
                          .join(', ') || 'No stock'}
                        )
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </FormSection>

            <FormSection title="3. Shipping, Tax & Notes">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-center">
                <FormField label="Shipping Charge (ETB)">
                  <CurrencyInput
                    value={shippingCharge}
                    onChange={(e) => setShippingCharge(e.target.value)}
                  />
                </FormField>
                <Switch
                  label="Tax Exempt Order"
                  checked={taxExempt}
                  onCheckedChange={setTaxExempt}
                />
              </div>
              <FormField label="Order Notes" optional>
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
              </FormField>
            </FormSection>
          </div>
        }
        aside={
          <DetailPanel
            title="Order Financial Preview"
            footer={
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  fullWidth
                  isLoading={createMutation.isPending}
                  onClick={() => handleSubmit(false)}
                >
                  Save Draft
                </Button>
                {canConfirm && (
                  <Button
                    fullWidth
                    isLoading={createMutation.isPending}
                    onClick={() => handleSubmit(true)}
                  >
                    Submit &amp; Confirm Order
                  </Button>
                )}
              </div>
            }
          >
            <div className="flex flex-col gap-3 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-muted">Line Items Subtotal</span>
                <MoneyDisplay amount={subtotal} />
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Shipping</span>
                <MoneyDisplay amount={Number(shippingCharge) || 0} />
              </div>
              <div className="flex justify-between border-t border-line-subtle pt-2 text-sm font-semibold">
                <span>Estimated Total</span>
                <MoneyDisplay amount={totalPreview} />
              </div>
              <InlineNotice tone="info">
                Order confirmation atomically reserves 100% of requested quantities across selected warehouses. Partial confirmation is not supported.
              </InlineNotice>
            </div>
          </DetailPanel>
        }
      />
    </div>
  );
}
