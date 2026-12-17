import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Plus, Wallet } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  DataTable,
  FilterBar,
  KpiCard,
  Pagination,
  SummaryStrip,
  type DataTableColumn,
} from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { MoneyDisplay } from '../../components/domain/MoneyDisplay';
import { PaymentStatusDisplay, type PaymentMethodKind } from '../../components/domain/PaymentStatusDisplay';
import { Alert, InlineNotice, useToast } from '../../components/feedback';
import { Card } from '../../components/layout';
import { Drawer, Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { Combobox } from '../../components/ui/Combobox';
import { CurrencyInput } from '../../components/ui/CurrencyInput';
import { FormField } from '../../components/ui/FormField';
import { RadioGroup } from '../../components/ui/RadioGroup';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { salesService } from '../../services/salesService';
import type { PaymentView } from '../../types/sales';
import { formatDateTime } from '../../utils/formatters';

export function PaymentsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { companyId, hasPermission } = useActiveScope();

  const canRecord = hasPermission(PERMISSIONS.PAYMENT_RECORD);
  const canAllocate = hasPermission(PERMISSIONS.PAYMENT_ALLOCATE);

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [page, setPage] = useState(0);
  const [recordOpen, setRecordOpen] = useState(false);

  const [paymentNumber, setPaymentNumber] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKind>('CASH');
  const [amount, setAmount] = useState('0');
  const [paymentReference, setPaymentReference] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [allocOrderId, setAllocOrderId] = useState('');
  const [allocAmount, setAllocAmount] = useState('');

  const paymentsQuery = useQuery({
    queryKey: ['payments', 'list', companyId, methodFilter, search, page],
    queryFn: () =>
      salesService.listPayments({
        paymentMethod: methodFilter || undefined,
        search: search || undefined,
        page,
        size: 20,
      }),
    enabled: Boolean(companyId),
  });

  const detailQuery = useQuery({
    queryKey: ['payments', 'detail', companyId, selectedPaymentId],
    queryFn: () => salesService.getPayment(selectedPaymentId!),
    enabled: Boolean(companyId) && Boolean(selectedPaymentId),
  });

  const customersQuery = useQuery({
    queryKey: ['customers', 'lookup-pay', companyId],
    queryFn: () => salesService.listCustomers({ status: 'ACTIVE', size: 100 }),
    enabled: Boolean(companyId) && hasPermission(PERMISSIONS.CUSTOMER_VIEW),
  });

  const customerOpenOrdersQuery = useQuery({
    queryKey: ['orders', 'open-for-alloc', companyId, detailQuery.data?.customerId],
    queryFn: () =>
      salesService.listOrders({
        customerId: detailQuery.data!.customerId,
        size: 50,
      }),
    enabled:
      Boolean(companyId) &&
      Boolean(detailQuery.data?.customerId) &&
      hasPermission(PERMISSIONS.ORDER_VIEW),
  });

  const recordMutation = useMutation({
    mutationFn: salesService.recordPayment,
    onSuccess: (created) => {
      pushToast({ tone: 'success', title: 'Payment recorded', message: created.paymentNumber });
      setRecordOpen(false);
      setPaymentNumber('');
      setAmount('0');
      setPaymentReference('');
      setNotes('');
      setFormError(null);
      setSelectedPaymentId(created.id);
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
    onError: (err) => setFormError(normalizeApiError(err).message),
  });

  const allocateMutation = useMutation({
    mutationFn: ({
      paymentId,
      salesOrderId,
      allocatedAmount,
    }: {
      paymentId: string;
      salesOrderId: string;
      allocatedAmount: number;
    }) => salesService.allocatePayment(paymentId, [{ salesOrderId, allocatedAmount }]),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Payment allocated to order' });
      setAllocOrderId('');
      setAllocAmount('');
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Allocation failed', message: normalizeApiError(err).message }),
  });

  const items = paymentsQuery.data?.items ?? [];
  const totalReceived = items.reduce((s, p) => s + p.amount, 0);
  const totalUnallocated = items.reduce((s, p) => s + p.unallocatedAmount, 0);

  const columns: DataTableColumn<PaymentView>[] = [
    {
      id: 'number',
      header: 'Payment #',
      accessor: (row) => (
        <button
          type="button"
          onClick={() => setSelectedPaymentId(row.id)}
          className="font-medium text-brand hover:underline"
        >
          <IdentifierChip value={row.paymentNumber} />
        </button>
      ),
    },
    { id: 'method', header: 'Method', accessor: (row) => row.paymentMethod },
    { id: 'ref', header: 'External Ref', accessor: (row) => row.paymentReference ?? '—' },
    {
      id: 'amount',
      header: 'Received',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.amount} currency={row.currency} />,
    },
    {
      id: 'unallocated',
      header: 'Unallocated',
      align: 'right',
      numeric: true,
      accessor: (row) => <MoneyDisplay amount={row.unallocatedAmount} currency={row.currency} />,
    },
    {
      id: 'receivedAt',
      header: 'Received At',
      accessor: (row) => <span className="text-xs tabular-nums">{formatDateTime(row.receivedAt)}</span>,
    },
    {
      id: 'actions',
      header: 'Details',
      align: 'right',
      accessor: (row) => (
        <Button size="sm" variant="outline" leadingIcon={Eye} onClick={() => setSelectedPaymentId(row.id)}>
          View
        </Button>
      ),
    },
  ];

  const openOrdersWithBalance = (customerOpenOrdersQuery.data?.items ?? []).filter(
    (o) => o.outstandingBalance > 0
  );

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Payments & Allocations"
        subtitle="Record externally received Cash, Bank Transfer, and Mobile Money payments and allocate across customer orders"
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Payments' }]}
        className="mb-0"
        actions={
          canRecord ? (
            <Button
              leadingIcon={Plus}
              onClick={() => {
                setFormError(null);
                setRecordOpen(true);
              }}
            >
              Record Payment
            </Button>
          ) : undefined
        }
      />

      <SummaryStrip columns={3} className="mb-5">
        <KpiCard label="Recorded Payments" value={paymentsQuery.data?.totalElements ?? 0} />
        <KpiCard label="Page Received Volume" value={<MoneyDisplay amount={totalReceived} />} />
        <KpiCard label="Page Unallocated Balance" value={<MoneyDisplay amount={totalUnallocated} />} />
      </SummaryStrip>

      <FilterBar
        searchSlot={
          <SearchInput
            placeholder="Search payment # or reference..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            onClear={() => setSearch('')}
          />
        }
        filtersSlot={
          <Select
            aria-label="Filter payment method"
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value);
              setPage(0);
            }}
            options={[
              { value: '', label: 'All Methods' },
              { value: 'CASH', label: 'CASH' },
              { value: 'BANK_TRANSFER', label: 'BANK_TRANSFER' },
              { value: 'MOBILE_MONEY', label: 'MOBILE_MONEY' },
            ]}
          />
        }
      />

      {paymentsQuery.isError ? (
        <Alert
          tone="error"
          title="Could not load payments"
          description={normalizeApiError(paymentsQuery.error).message}
        />
      ) : (
        <>
          <DataTable
            data={items}
            columns={columns}
            getRowKey={(row) => row.id}
            isLoading={paymentsQuery.isLoading}
            emptyState={{
              icon: Wallet,
              title: 'No customer payments recorded',
              description: 'Record Cash, Bank Transfer, or Mobile Money receipts here.',
            }}
          />
          {paymentsQuery.data && paymentsQuery.data.totalElements > 0 && (
            <Pagination
              page={paymentsQuery.data.page}
              size={paymentsQuery.data.size}
              totalElements={paymentsQuery.data.totalElements}
              totalPages={paymentsQuery.data.totalPages}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      <Modal
        open={recordOpen}
        onClose={() => setRecordOpen(false)}
        isLoading={recordMutation.isPending}
        title="Record Externally Received Payment"
        footer={
          <>
            <Button variant="outline" disabled={recordMutation.isPending} onClick={() => setRecordOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="record-payment-form" isLoading={recordMutation.isPending}>
              Record Payment
            </Button>
          </>
        }
      >
        <form
          id="record-payment-form"
          className="flex flex-col gap-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!paymentNumber.trim() || !customerId || Number(amount) <= 0) {
              setFormError('Payment number, customer, and positive amount are required.');
              return;
            }
            recordMutation.mutate({
              paymentNumber: paymentNumber.trim(),
              customerId,
              paymentMethod,
              amount: Number(amount),
              paymentReference: paymentReference.trim() || undefined,
              notes: notes.trim() || undefined,
            });
          }}
        >
          {formError && <Alert tone="error" title="Validation error" description={formError} />}
          <InlineNotice tone="info">
            Records externally settled funds only. No payment gateway or automated card charge occurs.
          </InlineNotice>
          <FormField label="Payment Number" required>
            <TextInput
              variant="code"
              placeholder="PAY-2026-001"
              value={paymentNumber}
              onChange={(e) => setPaymentNumber(e.target.value)}
            />
          </FormField>
          <FormField label="Customer" required>
            <Combobox
              value={customerId}
              onChange={setCustomerId}
              options={(customersQuery.data?.items ?? []).map((c) => ({
                value: c.id,
                label: c.customerName,
              }))}
            />
          </FormField>
          <FormField label="Payment Method" required>
            <RadioGroup
              value={paymentMethod}
              onChange={(val) => setPaymentMethod(val as PaymentMethodKind)}
              layout="horizontal"
              options={[
                { value: 'CASH', label: 'Cash' },
                { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
                { value: 'MOBILE_MONEY', label: 'Mobile Money' },
              ]}
            />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Amount (ETB)" required>
              <CurrencyInput value={amount} onChange={(e) => setAmount(e.target.value)} />
            </FormField>
            <FormField label="External Reference" optional>
              <TextInput
                variant="code"
                placeholder="CBE-TX-9910"
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
              />
            </FormField>
          </div>
          <FormField label="Notes" optional>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </FormField>
        </form>
      </Modal>

      <Drawer
        open={Boolean(selectedPaymentId)}
        onClose={() => setSelectedPaymentId(null)}
        title={detailQuery.data ? `Payment · ${detailQuery.data.paymentNumber}` : 'Payment Details'}
        size="lg"
      >
        {detailQuery.data && (
          <div className="flex flex-col gap-5">
            <PaymentStatusDisplay
              paymentNumber={detailQuery.data.paymentNumber}
              method={(detailQuery.data.paymentMethod as PaymentMethodKind) || 'CASH'}
              statusLabel={
                detailQuery.data.unallocatedAmount > 0 ? 'Partial / Unallocated' : 'Fully Allocated'
              }
              statusTone={detailQuery.data.unallocatedAmount > 0 ? 'warning' : 'success'}
              receivedAmount={detailQuery.data.amount}
              allocatedAmount={detailQuery.data.allocatedAmount}
              unallocatedAmount={detailQuery.data.unallocatedAmount}
              currency={detailQuery.data.currency}
            />

            {canAllocate && detailQuery.data.unallocatedAmount > 0 && (
              <Card>
                <h3 className="text-sm font-semibold text-ink mb-3">
                  Allocate Unallocated Balance to Order
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField label="Open Order">
                    <Select
                      value={allocOrderId}
                      onChange={(e) => setAllocOrderId(e.target.value)}
                      options={[
                        { value: '', label: 'Select open order...' },
                        ...openOrdersWithBalance.map((o) => ({
                          value: o.id,
                          label: `${o.orderNumber} (Outst: ${o.outstandingBalance})`,
                        })),
                      ]}
                    />
                  </FormField>
                  <FormField label="Allocate Amount (ETB)">
                    <CurrencyInput
                      value={allocAmount}
                      onChange={(e) => setAllocAmount(e.target.value)}
                    />
                  </FormField>
                </div>
                <div className="mt-3 flex justify-end">
                  <Button
                    isLoading={allocateMutation.isPending}
                    disabled={!allocOrderId || Number(allocAmount) <= 0}
                    onClick={() =>
                      allocateMutation.mutate({
                        paymentId: detailQuery.data!.id,
                        salesOrderId: allocOrderId,
                        allocatedAmount: Number(allocAmount),
                      })
                    }
                  >
                    Allocate Balance
                  </Button>
                </div>
              </Card>
            )}

            <Card>
              <h3 className="text-sm font-semibold text-ink mb-2">
                Applied Order Allocations ({detailQuery.data.allocations.length})
              </h3>
              <ul className="divide-y divide-line-subtle list-none p-0 m-0 text-xs">
                {detailQuery.data.allocations.map((alloc) => (
                  <li key={alloc.id} className="py-2 flex items-center justify-between">
                    <span className="font-mono">{alloc.salesOrderId}</span>
                    <MoneyDisplay amount={alloc.allocatedAmount} currency={alloc.currency} />
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        )}
      </Drawer>
    </div>
  );
}
