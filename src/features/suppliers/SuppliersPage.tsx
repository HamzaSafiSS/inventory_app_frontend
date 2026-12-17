import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, Power, PowerOff } from 'lucide-react';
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
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { Alert, useToast } from '../../components/feedback';
import { Card } from '../../components/layout';
import { Drawer, Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { SearchInput } from '../../components/ui/SearchInput';
import { Textarea } from '../../components/ui/Textarea';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { supplierService } from '../../services/supplierService';
import type { SupplierView } from '../../types/catalog';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function SuppliersPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { companyId, hasPermission } = useActiveScope();

  const canManage = hasPermission(PERMISSIONS.SUPPLIER_MANAGE);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);

  const [supplierCode, setSupplierCode] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const suppliersQuery = useQuery({
    queryKey: ['suppliers', 'list', companyId, search, page, size],
    queryFn: () =>
      supplierService.listSuppliers({
        search: search || undefined,
        page,
        size,
      }),
    enabled: Boolean(companyId),
  });

  const detailQuery = useQuery({
    queryKey: ['suppliers', 'detail', companyId, selectedSupplierId],
    queryFn: () => supplierService.getSupplier(selectedSupplierId!),
    enabled: Boolean(companyId) && Boolean(selectedSupplierId),
  });

  const createMutation = useMutation({
    mutationFn: supplierService.createSupplier,
    onSuccess: (created) => {
      pushToast({ tone: 'success', title: 'Supplier created', message: created.supplierName });
      setCreateOpen(false);
      setSupplierCode('');
      setSupplierName('');
      setEmail('');
      setPhoneNumber('');
      setAddress('');
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ['suppliers', 'list', companyId] });
    },
    onError: (err) => setFormError(normalizeApiError(err).message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      active ? supplierService.activateSupplier(id) : supplierService.deactivateSupplier(id),
    onSuccess: (updated) => {
      pushToast({
        tone: 'success',
        title: 'Supplier updated',
        message: `${updated.supplierName} is ${updated.status}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
  });

  const columns: DataTableColumn<SupplierView>[] = [
    {
      id: 'code',
      header: 'Code',
      accessor: (row) => (row.supplierCode ? <IdentifierChip value={row.supplierCode} /> : '—'),
    },
    {
      id: 'name',
      header: 'Supplier Name',
      accessor: (row) => (
        <button
          type="button"
          onClick={() => setSelectedSupplierId(row.id)}
          className="text-left font-semibold text-brand hover:underline"
        >
          {row.supplierName}
        </button>
      ),
    },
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
            label: 'Inspect',
            onClick: () => setSelectedSupplierId(row.id),
          }}
          menuItems={
            canManage
              ? [
                  row.status === 'ACTIVE'
                    ? {
                        id: 'deactivate',
                        label: 'Deactivate',
                        icon: PowerOff,
                        tone: 'danger',
                        onSelect: () => statusMutation.mutate({ id: row.id, active: false }),
                      }
                    : {
                        id: 'activate',
                        label: 'Activate',
                        icon: Power,
                        onSelect: () => statusMutation.mutate({ id: row.id, active: true }),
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
        title="Suppliers Directory"
        subtitle="Manage vendor contacts and supplied variant mappings"
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Suppliers' }]}
        className="mb-0"
        actions={
          canManage ? (
            <Button leadingIcon={Plus} onClick={() => setCreateOpen(true)}>
              Add Supplier
            </Button>
          ) : undefined
        }
      />

      <FilterBar
        searchSlot={
          <SearchInput
            placeholder="Search supplier code or name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            onClear={() => setSearch('')}
          />
        }
      />

      {suppliersQuery.isError ? (
        <Alert
          tone="error"
          title="Could not load suppliers"
          description={normalizeApiError(suppliersQuery.error).message}
        />
      ) : (
        <>
          <DataTable
            data={suppliersQuery.data?.items ?? []}
            columns={columns}
            getRowKey={(row) => row.id}
            isLoading={suppliersQuery.isLoading}
            emptyState={{
              icon: Building2,
              title: 'No suppliers recorded',
              description: 'Add suppliers to create purchase orders and goods receipts.',
            }}
          />
          {suppliersQuery.data && suppliersQuery.data.totalElements > 0 && (
            <Pagination
              page={suppliersQuery.data.page}
              size={suppliersQuery.data.size}
              totalElements={suppliersQuery.data.totalElements}
              totalPages={suppliersQuery.data.totalPages}
              onPageChange={setPage}
              onSizeChange={setSize}
            />
          )}
        </>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        isLoading={createMutation.isPending}
        title="Create Supplier"
        footer={
          <>
            <Button variant="outline" disabled={createMutation.isPending} onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-supplier-form" isLoading={createMutation.isPending}>
              Save Supplier
            </Button>
          </>
        }
      >
        <form
          id="create-supplier-form"
          className="flex flex-col gap-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!supplierName.trim()) {
              setFormError('Supplier name is required.');
              return;
            }
            createMutation.mutate({
              supplierCode: supplierCode.trim() || undefined,
              supplierName: supplierName.trim(),
              email: email.trim() || undefined,
              phoneNumber: phoneNumber.trim() || undefined,
              address: address.trim() || undefined,
            });
          }}
        >
          {formError && <Alert tone="error" title="Error" description={formError} />}
          <FormField label="Supplier Code" optional>
            <TextInput variant="code" value={supplierCode} onChange={(e) => setSupplierCode(e.target.value)} />
          </FormField>
          <FormField label="Supplier Name" required>
            <TextInput value={supplierName} onChange={(e) => setSupplierName(e.target.value)} />
          </FormField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Email" optional>
              <TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </FormField>
            <FormField label="Phone" optional>
              <TextInput value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
            </FormField>
          </div>
          <FormField label="Address" optional>
            <Textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={2} />
          </FormField>
        </form>
      </Modal>

      <Drawer
        open={Boolean(selectedSupplierId)}
        onClose={() => setSelectedSupplierId(null)}
        title={detailQuery.data?.supplierName ?? 'Supplier Details'}
        size="lg"
      >
        {detailQuery.data && (
          <div className="flex flex-col gap-5">
            <Card>
              <InfoList
                columns={2}
                items={[
                  { label: 'Code', value: detailQuery.data.supplierCode ?? '—', mono: true },
                  { label: 'Status', value: detailQuery.data.status },
                  { label: 'Email', value: detailQuery.data.email ?? '—' },
                  { label: 'Phone', value: detailQuery.data.phoneNumber ?? '—' },
                ]}
              />
            </Card>
            <Card>
              <h3 className="text-sm font-semibold text-ink">
                Contacts ({detailQuery.data.contacts.length})
              </h3>
              <ul className="mt-2 divide-y divide-line-subtle list-none p-0 m-0 text-xs">
                {detailQuery.data.contacts.map((c) => (
                  <li key={c.id} className="py-2 flex items-center justify-between">
                    <span>{c.contactName} ({c.position ?? 'Contact'})</span>
                    <span className="text-ink-muted">{c.email ?? c.phoneNumber ?? '—'}</span>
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
