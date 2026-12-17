import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Users } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  DataTable,
  FilterBar,
  InfoList,
  Pagination,
  RowActions,
  type DataTableColumn,
} from '../../components/data-display';
import { Alert, useToast } from '../../components/feedback';
import { Card } from '../../components/layout';
import { Drawer, Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { FormField } from '../../components/ui/FormField';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { salesService } from '../../services/salesService';
import type { CustomerView } from '../../types/sales';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function CustomersPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { companyId, hasPermission } = useActiveScope();

  const canManage = hasPermission(PERMISSIONS.CUSTOMER_MANAGE);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const [customerType, setCustomerType] = useState('BUSINESS');
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [tin, setTin] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [city, setCity] = useState('Addis Ababa');
  const [street, setStreet] = useState('');
  const [isDefaultAddr, setIsDefaultAddr] = useState(true);

  const customersQuery = useQuery({
    queryKey: ['customers', 'list', companyId, search, page],
    queryFn: () => salesService.listCustomers({ search: search || undefined, page, size: 20 }),
    enabled: Boolean(companyId),
  });

  const detailQuery = useQuery({
    queryKey: ['customers', 'detail', companyId, selectedCustomerId],
    queryFn: () => salesService.getCustomerDetail(selectedCustomerId!),
    enabled: Boolean(companyId) && Boolean(selectedCustomerId),
  });

  const createMutation = useMutation({
    mutationFn: salesService.createCustomer,
    onSuccess: (created) => {
      pushToast({ tone: 'success', title: 'Customer created', message: created.customerName });
      setCreateOpen(false);
      setCustomerName('');
      setEmail('');
      setPhoneNumber('');
      setTin('');
      setFormError(null);
      setSelectedCustomerId(created.id);
      void queryClient.invalidateQueries({ queryKey: ['customers', 'list'] });
    },
    onError: (err) => setFormError(normalizeApiError(err).message),
  });

  const addAddressMutation = useMutation({
    mutationFn: (payload: { city: string; street?: string; isDefault: boolean }) =>
      salesService.addCustomerAddress(selectedCustomerId!, {
        addressType: 'DELIVERY',
        country: 'Ethiopia',
        city: payload.city,
        street: payload.street,
        isDefault: payload.isDefault,
      }),
    onSuccess: () => {
      setStreet('');
      pushToast({ tone: 'success', title: 'Delivery address added' });
      void queryClient.invalidateQueries({ queryKey: ['customers', 'detail', companyId, selectedCustomerId] });
    },
    onError: (err) =>
      pushToast({ tone: 'error', title: 'Address failed', message: normalizeApiError(err).message }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'activate' | 'deactivate' | 'suspend' }) =>
      salesService.updateCustomerStatus(id, action),
    onSuccess: (updated) => {
      pushToast({ tone: 'success', title: `Customer ${updated.status}` });
      void queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  const columns: DataTableColumn<CustomerView>[] = [
    {
      id: 'name',
      header: 'Customer',
      accessor: (row) => (
        <button
          type="button"
          onClick={() => setSelectedCustomerId(row.id)}
          className="text-left font-semibold text-brand hover:underline"
        >
          {row.customerName}
        </button>
      ),
    },
    { id: 'type', header: 'Type', accessor: (row) => row.customerType },
    { id: 'email', header: 'Email', accessor: (row) => row.email ?? '—' },
    { id: 'phone', header: 'Phone', accessor: (row) => row.phoneNumber ?? '—' },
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
            onClick: () => setSelectedCustomerId(row.id),
          }}
          menuItems={
            canManage
              ? [
                  {
                    id: 'activate',
                    label: 'Activate',
                    onSelect: () => statusMutation.mutate({ id: row.id, action: 'activate' }),
                  },
                  {
                    id: 'deactivate',
                    label: 'Deactivate',
                    tone: 'danger',
                    onSelect: () => statusMutation.mutate({ id: row.id, action: 'deactivate' }),
                  },
                ]
              : undefined
          }
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Customers Directory"
        subtitle="Company-scoped customer records, saved delivery addresses, and contacts"
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Customers' }]}
        className="mb-0"
        actions={
          canManage ? (
            <Button leadingIcon={Plus} onClick={() => setCreateOpen(true)}>
              New Customer
            </Button>
          ) : undefined
        }
      />

      <FilterBar
        searchSlot={
          <SearchInput
            placeholder="Search customer name, email, or phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            onClear={() => setSearch('')}
          />
        }
      />

      {customersQuery.isError ? (
        <Alert
          tone="error"
          title="Could not load customers"
          description={normalizeApiError(customersQuery.error).message}
        />
      ) : (
        <>
          <DataTable
            data={customersQuery.data?.items ?? []}
            columns={columns}
            getRowKey={(row) => row.id}
            isLoading={customersQuery.isLoading}
            emptyState={{
              icon: Users,
              title: 'No customers found',
              description: 'Add a company customer to create staff orders and record payments.',
            }}
          />
          {customersQuery.data && customersQuery.data.totalElements > 0 && (
            <Pagination
              page={customersQuery.data.page}
              size={customersQuery.data.size}
              totalElements={customersQuery.data.totalElements}
              totalPages={customersQuery.data.totalPages}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        isLoading={createMutation.isPending}
        title="Create Company Customer"
        footer={
          <>
            <Button variant="outline" disabled={createMutation.isPending} onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="customer-form" isLoading={createMutation.isPending}>
              Save Customer
            </Button>
          </>
        }
      >
        <form
          id="customer-form"
          className="flex flex-col gap-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!customerName.trim()) {
              setFormError('Customer name is required.');
              return;
            }
            createMutation.mutate({
              customerType,
              customerName: customerName.trim(),
              email: email.trim() || undefined,
              phoneNumber: phoneNumber.trim() || undefined,
              taxIdentificationNumber: tin.trim() || undefined,
            });
          }}
        >
          {formError && <Alert tone="error" title="Error" description={formError} />}
          <FormField label="Customer Type" required>
            <Select
              value={customerType}
              onChange={(e) => setCustomerType(e.target.value)}
              options={[
                { value: 'BUSINESS', label: 'BUSINESS' },
                { value: 'INDIVIDUAL', label: 'INDIVIDUAL' },
              ]}
            />
          </FormField>
          <FormField label="Customer Name" required>
            <TextInput value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Email" optional>
              <TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </FormField>
            <FormField label="Phone" optional>
              <TextInput value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
            </FormField>
          </div>
          <FormField label="TIN" optional>
            <TextInput variant="code" value={tin} onChange={(e) => setTin(e.target.value)} />
          </FormField>
        </form>
      </Modal>

      <Drawer
        open={Boolean(selectedCustomerId)}
        onClose={() => setSelectedCustomerId(null)}
        title={detailQuery.data?.customerName ?? 'Customer Detail'}
        size="lg"
      >
        {detailQuery.data && (
          <div className="flex flex-col gap-5">
            <Card>
              <InfoList
                columns={2}
                items={[
                  { label: 'Type', value: detailQuery.data.customerType },
                  { label: 'Status', value: detailQuery.data.status },
                  { label: 'Email', value: detailQuery.data.email ?? '—' },
                  { label: 'Phone', value: detailQuery.data.phoneNumber ?? '—' },
                ]}
              />
            </Card>
            <Card>
              <h3 className="text-sm font-semibold text-ink mb-2">
                Delivery Addresses ({detailQuery.data.addresses.length})
              </h3>
              <ul className="divide-y divide-line-subtle list-none p-0 m-0 text-xs">
                {detailQuery.data.addresses.map((addr) => (
                  <li key={addr.id} className="py-2 flex items-center justify-between gap-2">
                    <span>
                      {addr.city}
                      {addr.street ? `, ${addr.street}` : ''} ({addr.addressType})
                    </span>
                    {addr.isDefault && <StatusBadge size="sm" label="Default" tone="success" />}
                  </li>
                ))}
              </ul>
              {canManage && (
                <form
                  className="mt-4 flex flex-col gap-2.5 border-t border-line-subtle pt-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!city.trim()) return;
                    addAddressMutation.mutate({
                      city: city.trim(),
                      street: street.trim() || undefined,
                      isDefault: isDefaultAddr,
                    });
                  }}
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <TextInput
                      placeholder="City (e.g. Addis Ababa)"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                    <TextInput
                      placeholder="Street / Sub-city"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Checkbox
                      label="Default shipping address"
                      checked={isDefaultAddr}
                      onChange={(e) => setIsDefaultAddr(e.target.checked)}
                    />
                    <Button size="sm" type="submit" isLoading={addAddressMutation.isPending}>
                      Add Address
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          </div>
        )}
      </Drawer>
    </div>
  );
}
