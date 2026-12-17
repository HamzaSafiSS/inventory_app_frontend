import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, Trash2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import { PageHeader } from '../../components/common/PageHeader';
import { Alert, EmptyState, InlineNotice, Skeleton, useToast } from '../../components/feedback';
import { Card, DetailPanel, FormSection, SplitLayout } from '../../components/layout';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { FormField } from '../../components/ui/FormField';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { TextInput } from '../../components/ui/TextInput';
import { normalizeApiError } from '../../services/apiClient';
import { portalAuthService } from '../../services/portalAuthService';
import { portalService } from '../../services/portalService';
import type { CreatePortalOrderCommand } from '../../types/portal';
import { formatQuantity } from '../../utils/formatters';
import { usePortalAuth } from '../authentication/PortalAuthContext';
import { buildLinkedScopeKey, formatLinkedAddress } from './portalUtils';

interface DraftOrderLine {
  key: string;
  productVariantId: string;
  quantity: string;
  notes: string;
  knownLabel?: string;
}

const portalOrderSchema = z.object({
  customerId: z.string().trim().min(1, 'Select a linked customer account'),
  orderNumber: z
    .string()
    .trim()
    .min(1, 'Order number is required')
    .max(80, 'Order number must be 80 characters or less'),
  deliveryAddressId: z.string().trim().optional(),
  shippingCharge: z
    .string()
    .trim()
    .optional()
    .refine((val) => {
      if (!val) return true;
      const num = Number(val);
      return Number.isFinite(num) && num >= 0;
    }, 'Shipping charge must be a non-negative number'),
  confirmImmediately: z.boolean(),
  notes: z.string().trim().max(2000, 'Notes must be 2000 characters or less').optional(),
  items: z
    .array(
      z.object({
        productVariantId: z
          .string()
          .trim()
          .uuid('Enter a valid Product Variant UUID'),
        quantity: z
          .string()
          .trim()
          .min(1, 'Quantity is required')
          .transform((val) => Number(val))
          .refine((num) => Number.isFinite(num), 'Enter a valid numeric quantity')
          .refine((num) => num >= 0.0001, 'Quantity must be greater than zero'),
        notes: z.string().trim().max(1000, 'Line notes must be 1000 characters or less').optional(),
      })
    )
    .min(1, 'At least one order item is required'),
});

function generatePortalOrderNumber(): string {
  const now = new Date();
  const datePart = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}`;
  const randPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PRT-${datePart}-${randPart}`;
}

function createEmptyLine(): DraftOrderLine {
  return {
    key: `line-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    productVariantId: '',
    quantity: '1',
    notes: '',
  };
}

export function PortalCreateOrderPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { account, linkedCompanies, selectedCompanyId, selectLinkedCompany } = usePortalAuth();
  const linkedScopeKey = buildLinkedScopeKey(linkedCompanies);

  const initialCustomerFromQuery = searchParams.get('customerId');
  const initialAddressFromQuery = searchParams.get('addressId');
  const reorderFromOrderId = searchParams.get('reorderFrom');

  const reorderQuery = useQuery({
    queryKey: ['portal', 'orders', 'reorder-source', account?.id, linkedScopeKey, reorderFromOrderId],
    queryFn: () => portalService.getPortalOrder(reorderFromOrderId!),
    enabled: Boolean(reorderFromOrderId),
  });

  const reorderSource = reorderQuery.data;

  const defaultCompany =
    (reorderSource
      ? linkedCompanies.find((c) => c.customerId === reorderSource.customerId)
      : undefined) ??
    linkedCompanies.find((c) => c.customerId === initialCustomerFromQuery) ??
    linkedCompanies.find((c) => c.companyId === selectedCompanyId) ??
    linkedCompanies[0] ??
    null;

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const customerId =
    selectedCustomerId && linkedCompanies.some((c) => c.customerId === selectedCustomerId)
      ? selectedCustomerId
      : (defaultCompany?.customerId ?? '');

  const [orderNumber, setOrderNumber] = useState(generatePortalOrderNumber);
  const [selectedDeliveryAddressId, setSelectedDeliveryAddressId] = useState<string | null>(
    initialAddressFromQuery
  );
  const [shippingCharge, setShippingCharge] = useState('');
  const [confirmImmediately, setConfirmImmediately] = useState(true);
  const [notes, setNotes] = useState('');
  const [editedLines, setEditedLines] = useState<DraftOrderLine[] | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<{
    message: string;
    correlationId?: string;
  } | null>(null);

  const reorderLines = useMemo<DraftOrderLine[] | null>(() => {
    if (!reorderSource || reorderSource.items.length === 0) return null;
    return reorderSource.items.map((item) => ({
      key: `reorder-${item.id}`,
      productVariantId: item.productVariantId,
      quantity: String(item.orderedQuantity),
      notes: '',
      knownLabel: `${item.skuSnapshot} — ${item.productNameSnapshot} (${item.variantNameSnapshot})`,
    }));
  }, [reorderSource]);

  const [fallbackLines] = useState<DraftOrderLine[]>(() => [createEmptyLine()]);
  const lines = editedLines ?? reorderLines ?? fallbackLines;

  const addressesQuery = useQuery({
    queryKey: ['portal', 'customer-addresses', account?.id, customerId],
    queryFn: () => portalAuthService.listLinkedCustomerAddresses(customerId),
    enabled: Boolean(customerId),
  });

  const addresses = useMemo(() => addressesQuery.data ?? [], [addressesQuery.data]);
  const activeAddresses = useMemo(
    () => addresses.filter((a) => a.status === 'ACTIVE'),
    [addresses]
  );
  const defaultAddr = activeAddresses.find((a) => a.isDefault) ?? activeAddresses[0];
  const preferredReorderAddressId =
    reorderSource?.deliveryAddressId &&
    addresses.some((a) => a.id === reorderSource.deliveryAddressId)
      ? reorderSource.deliveryAddressId
      : null;
  const deliveryAddressId =
    selectedDeliveryAddressId !== null
      ? selectedDeliveryAddressId === '' ||
        addresses.some((a) => a.id === selectedDeliveryAddressId)
        ? selectedDeliveryAddressId
        : (preferredReorderAddressId ?? defaultAddr?.id ?? '')
      : (preferredReorderAddressId ?? defaultAddr?.id ?? '');

  const createMutation = useMutation({
    mutationFn: (command: CreatePortalOrderCommand) => portalService.createPortalOrder(command),
    onSuccess: (created) => {
      pushToast({
        tone: 'success',
        title: `Order ${created.orderNumber} placed`,
        message:
          created.status === 'CONFIRMED'
            ? 'Your order has been confirmed and stock reserved.'
            : 'Your draft order has been created.',
      });
      void queryClient.invalidateQueries({ queryKey: ['portal', 'orders'] });
      navigate(`/portal/orders/${created.id}`);
    },
    onError: (err) => {
      const normalized = normalizeApiError(err);
      setSubmitError({
        message: normalized.message,
        correlationId: normalized.correlationId,
      });
      if (normalized.fieldErrors.length > 0) {
        const next: Record<string, string> = {};
        for (const fe of normalized.fieldErrors) {
          next[fe.field] = fe.message;
        }
        setFieldErrors((prev) => ({ ...prev, ...next }));
      }
    },
  });

  if (linkedCompanies.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Place Order"
          subtitle="SKU and variant order entry for linked customer accounts."
          breadcrumbs={[
            { label: 'Overview', to: '/portal' },
            { label: 'Place Order' },
          ]}
        />
        <EmptyState
          icon={Building2}
          title="Seller link required to place orders"
          description="Your portal account is not linked to any seller customer record yet. Contact your seller representative to link your account."
          action={
            <Button variant="outline" onClick={() => navigate('/portal/profile')}>
              View Profile
            </Button>
          }
        />
      </div>
    );
  }

  const selectedCompany =
    linkedCompanies.find((c) => c.customerId === customerId) ?? linkedCompanies[0];
  const selectedAddress = addresses.find((a) => a.id === deliveryAddressId) ?? null;

  const totalRequestedQty = lines.reduce((sum, line) => {
    const qty = Number(line.quantity);
    return Number.isFinite(qty) && qty > 0 ? sum + qty : sum;
  }, 0);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const parsed = portalOrderSchema.safeParse({
      customerId,
      orderNumber,
      deliveryAddressId: deliveryAddressId || undefined,
      shippingCharge: shippingCharge || undefined,
      confirmImmediately,
      notes: notes || undefined,
      items: lines.map((line) => ({
        productVariantId: line.productVariantId,
        quantity: line.quantity,
        notes: line.notes || undefined,
      })),
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.');
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    const parsedShipping =
      parsed.data.shippingCharge && parsed.data.shippingCharge.length > 0
        ? Number(parsed.data.shippingCharge)
        : undefined;

    createMutation.mutate({
      orderNumber: parsed.data.orderNumber,
      customerId: parsed.data.customerId,
      deliveryAddressId: parsed.data.deliveryAddressId || undefined,
      shippingCharge: parsedShipping,
      confirmImmediately: parsed.data.confirmImmediately,
      notes: parsed.data.notes || undefined,
      items: parsed.data.items.map((item) => ({
        productVariantId: item.productVariantId,
        quantity: item.quantity,
        notes: item.notes || undefined,
      })),
    });
  };

  const updateLine = (key: string, patch: Partial<DraftOrderLine>) => {
    setEditedLines((prev) =>
      (prev ?? lines).map((line) =>
        line.key === key
          ? {
              ...line,
              ...patch,
              knownLabel:
                patch.productVariantId !== undefined &&
                patch.productVariantId !== line.productVariantId
                  ? undefined
                  : line.knownLabel,
            }
          : line
      )
    );
  };

  return (
    <div className="flex flex-col gap-5 pb-20 md:pb-0">
      <PageHeader
        title="Place Order"
        subtitle="Enter known product variant IDs and requested quantities for your seller."
        breadcrumbs={[
          { label: 'Overview', to: '/portal' },
          { label: 'My Orders', to: '/portal/orders' },
          { label: 'Place Order' },
        ]}
      />

      <InlineNotice tone="info">
        <strong>SKU / Variant Entry (v1):</strong> Product catalog browsing is deferred in v1.
        Enter the exact Product Variant ID (UUID) supplied by your seller (or copy/reorder from a
        previous order) and specify the requested quantity. Unit pricing, discounts, taxes, and
        stock availability are validated authoritatively when your order is placed.
      </InlineNotice>

      {reorderQuery.isError && (
        <Alert
          tone="warning"
          title="Could not prefill items from previous order"
          description={normalizeApiError(reorderQuery.error).message}
        />
      )}

      {submitError && (
        <Alert
          tone="error"
          title="Could not place order"
          description={submitError.message}
          correlationId={submitError.correlationId}
          onDismiss={() => setSubmitError(null)}
        />
      )}

      <form id="portal-create-order-form" onSubmit={handleSubmit} noValidate>
        <SplitLayout
          main={
            <>
              <FormSection
                title="Seller & Order Reference"
                description="Choose the linked customer profile and reference number for this order."
                columns={2}
              >
                <FormField
                  label="Seller & Customer Account"
                  htmlFor="portal-order-customer"
                  required
                  error={fieldErrors.customerId}
                >
                  <Select
                    id="portal-order-customer"
                    value={customerId}
                    isInvalid={Boolean(fieldErrors.customerId)}
                    options={linkedCompanies.map((c) => ({
                      value: c.customerId,
                      label: `${c.companyName} (${c.companyCode}) — ${c.customerName}`,
                    }))}
                    onChange={(e) => {
                      const nextCustomerId = e.target.value;
                      setSelectedCustomerId(nextCustomerId);
                      setSelectedDeliveryAddressId(null);
                      const match = linkedCompanies.find((c) => c.customerId === nextCustomerId);
                      if (match) {
                        selectLinkedCompany(match.companyId);
                      }
                    }}
                  />
                </FormField>

                <FormField
                  label="Order Number"
                  htmlFor="portal-order-number"
                  required
                  helperText="Unique order reference (up to 80 characters)"
                  error={fieldErrors.orderNumber}
                >
                  <TextInput
                    id="portal-order-number"
                    value={orderNumber}
                    maxLength={80}
                    isInvalid={Boolean(fieldErrors.orderNumber)}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    className="font-mono"
                  />
                </FormField>

                <FormField
                  label="Delivery Address"
                  htmlFor="portal-order-address"
                  helperText="Saved delivery addresses linked to this customer account"
                >
                  {addressesQuery.isLoading ? (
                    <Skeleton variant="text" rows={1} />
                  ) : (
                    <Select
                      id="portal-order-address"
                      value={deliveryAddressId}
                      options={[
                        { value: '', label: 'No specific delivery address' },
                        ...activeAddresses.map((addr) => ({
                          value: addr.id,
                          label: `${addr.addressType}${addr.isDefault ? ' (Default)' : ''} — ${formatLinkedAddress(addr)}`,
                        })),
                      ]}
                      onChange={(e) => setSelectedDeliveryAddressId(e.target.value)}
                    />
                  )}
                </FormField>

                <FormField
                  label="Shipping Charge (Optional)"
                  htmlFor="portal-order-shipping"
                  helperText="Leave blank unless agreed with seller"
                  error={fieldErrors.shippingCharge}
                >
                  <TextInput
                    id="portal-order-shipping"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={shippingCharge}
                    isInvalid={Boolean(fieldErrors.shippingCharge)}
                    onChange={(e) => setShippingCharge(e.target.value)}
                  />
                </FormField>

                {addressesQuery.isError && (
                  <div className="md:col-span-2">
                    <Alert
                      tone="warning"
                      title="Could not load saved addresses"
                      description={normalizeApiError(addressesQuery.error).message}
                    />
                  </div>
                )}

                {selectedAddress && (
                  <div className="md:col-span-2 rounded-md border border-line-subtle bg-subtle/50 p-3 text-xs text-ink-secondary">
                    <span className="font-semibold text-ink">Selected Destination: </span>
                    <span>{formatLinkedAddress(selectedAddress)}</span>
                    {selectedAddress.addressDescription && (
                      <span className="block mt-0.5 text-ink-muted">
                        {selectedAddress.addressDescription}
                      </span>
                    )}
                  </div>
                )}
              </FormSection>

              <Card className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle pb-3">
                  <div>
                    <h2 className="text-base font-semibold text-ink">
                      Order Items (Product Variant IDs)
                    </h2>
                    <p className="m-0 text-xs text-ink-muted">
                      Specify each variant UUID and requested quantity.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    leadingIcon={Plus}
                    onClick={() => setEditedLines((prev) => [...(prev ?? lines), createEmptyLine()])}
                  >
                    Add Line Item
                  </Button>
                </div>

                {fieldErrors.items && (
                  <Alert tone="error" title="Line item error" description={fieldErrors.items} />
                )}

                <div className="flex flex-col gap-4">
                  {lines.map((line, index) => {
                    const variantError = fieldErrors[`items.${index}.productVariantId`];
                    const qtyError = fieldErrors[`items.${index}.quantity`];
                    const notesError = fieldErrors[`items.${index}.notes`];

                    return (
                      <div
                        key={line.key}
                        className="flex flex-col gap-3 rounded-lg border border-line-subtle bg-subtle/30 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                            Item #{index + 1}
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            leadingIcon={Trash2}
                            disabled={lines.length <= 1}
                            aria-label={`Remove item ${index + 1}`}
                            onClick={() =>
                              setEditedLines((prev) =>
                                (prev ?? lines).filter((item) => item.key !== line.key)
                              )
                            }
                          >
                            Remove
                          </Button>
                        </div>

                        {line.knownLabel && (
                          <div className="rounded-sm bg-brand-tint px-2.5 py-1.5 text-xs font-medium text-brand">
                            Verified from previous order: {line.knownLabel}
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                          <div className="md:col-span-8">
                            <FormField
                              label="Product Variant ID (UUID)"
                              htmlFor={`variant-id-${line.key}`}
                              required
                              error={variantError}
                            >
                              <TextInput
                                id={`variant-id-${line.key}`}
                                placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                                value={line.productVariantId}
                                isInvalid={Boolean(variantError)}
                                onChange={(e) =>
                                  updateLine(line.key, { productVariantId: e.target.value })
                                }
                                className="font-mono text-xs"
                              />
                            </FormField>
                          </div>

                          <div className="md:col-span-4">
                            <FormField
                              label="Quantity"
                              htmlFor={`variant-qty-${line.key}`}
                              required
                              error={qtyError}
                            >
                              <TextInput
                                id={`variant-qty-${line.key}`}
                                type="number"
                                min="0.0001"
                                step="any"
                                value={line.quantity}
                                isInvalid={Boolean(qtyError)}
                                onChange={(e) => updateLine(line.key, { quantity: e.target.value })}
                              />
                            </FormField>
                          </div>

                          <div className="md:col-span-12">
                            <FormField
                              label="Line Notes (Optional)"
                              htmlFor={`variant-notes-${line.key}`}
                              error={notesError}
                            >
                              <TextInput
                                id={`variant-notes-${line.key}`}
                                placeholder="Optional delivery or packaging instructions for this line"
                                maxLength={1000}
                                value={line.notes}
                                isInvalid={Boolean(notesError)}
                                onChange={(e) => updateLine(line.key, { notes: e.target.value })}
                              />
                            </FormField>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <FormSection title="Order Options & Notes" columns={1}>
                <Checkbox
                  label="Confirm order immediately and reserve stock"
                  description="When enabled, available stock is reserved under a timed reservation window. Leave unchecked to save as a draft first."
                  checked={confirmImmediately}
                  onChange={(e) => setConfirmImmediately(e.target.checked)}
                />

                <FormField
                  label="Order Notes (Optional)"
                  htmlFor="portal-order-notes"
                  error={fieldErrors.notes}
                >
                  <Textarea
                    id="portal-order-notes"
                    placeholder="Additional notes for your seller..."
                    maxLength={2000}
                    value={notes}
                    isInvalid={Boolean(fieldErrors.notes)}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </FormField>
              </FormSection>
            </>
          }
          aside={
            <DetailPanel
              title="Order Summary"
              footer={
                <div className="hidden md:flex flex-col gap-2">
                  <Button
                    type="submit"
                    isLoading={createMutation.isPending}
                    className="w-full"
                  >
                    {confirmImmediately ? 'Place & Confirm Order' : 'Save Draft Order'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={createMutation.isPending}
                    onClick={() => navigate('/portal/orders')}
                    className="w-full"
                  >
                    Cancel
                  </Button>
                </div>
              }
            >
              <dl className="m-0 flex flex-col gap-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Seller</dt>
                  <dd className="m-0 font-medium text-ink">
                    {selectedCompany?.companyName ?? '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Customer</dt>
                  <dd className="m-0 font-medium text-ink">
                    {selectedCompany?.customerName ?? '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Line Items</dt>
                  <dd className="m-0 font-semibold tabular-nums text-ink">{lines.length}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Total Requested Qty</dt>
                  <dd className="m-0 font-semibold tabular-nums text-ink">
                    {formatQuantity(totalRequestedQty)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Submission Mode</dt>
                  <dd className="m-0 font-medium text-ink">
                    {confirmImmediately ? 'Immediate Confirmation' : 'Draft'}
                  </dd>
                </div>
              </dl>

              <InlineNotice tone="info">
                Final item prices, taxes, and stock allocation are calculated by the backend upon
                submission.
              </InlineNotice>
            </DetailPanel>
          }
        />

        {/* Mobile Sticky Bottom Action Bar */}
        <div className="fixed inset-x-0 bottom-0 z-[var(--z-sticky)] flex items-center gap-2 border-t border-line-subtle bg-surface px-4 py-3 shadow-md md:hidden">
          <Button
            type="button"
            variant="outline"
            disabled={createMutation.isPending}
            onClick={() => navigate('/portal/orders')}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={createMutation.isPending}
            className="flex-[2]"
          >
            {confirmImmediately ? 'Place & Confirm' : 'Save Draft'}
          </Button>
        </div>
      </form>
    </div>
  );
}
