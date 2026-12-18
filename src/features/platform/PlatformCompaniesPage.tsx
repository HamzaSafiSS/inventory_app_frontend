import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, RefreshCw } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, type DataTableColumn } from '../../components/data-display';
import { Alert } from '../../components/feedback/Alert';
import { Card } from '../../components/layout/Card';
import { Button } from '../../components/ui/Button';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { companyService } from '../../services/companyService';
import type { CompanyView } from '../../types/auth';
import { formatDateTime } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';
import { useEmployeeAuth } from '../authentication/EmployeeAuthContext';

export function PlatformCompaniesPage() {
  const { hasPermission } = useEmployeeAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const canUpdateCompany = hasPermission(PERMISSIONS.PLATFORM_COMPANY_UPDATE);

  const companiesQuery = useQuery({
    queryKey: ['platform', 'companies', search],
    queryFn: () =>
      companyService.listPlatformCompanies({
        search: search.trim() || undefined,
        size: 50,
      }),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (company: CompanyView) =>
      company.status === 'ACTIVE'
        ? companyService.deactivatePlatformCompany(company.id)
        : companyService.activatePlatformCompany(company.id),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['platform', 'companies'] });
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'Failed to update company status');
    },
  });

  const columns: DataTableColumn<CompanyView>[] = [
    {
      id: 'companyCode',
      header: 'Code',
      accessor: (row) => (
        <code className="rounded-xs bg-subtle px-1.5 py-0.5 font-mono text-xs font-semibold text-ink">
          {row.companyCode}
        </code>
      ),
    },
    {
      id: 'companyName',
      header: 'Company Name',
      accessor: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.companyName}</p>
          {row.email && <p className="truncate text-xs text-ink-muted">{row.email}</p>}
        </div>
      ),
    },
    {
      id: 'currency',
      header: 'Currency',
      accessor: (row) => <span className="text-xs font-medium text-ink">{row.defaultCurrency}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const badge = getStatusBadgeMeta(row.status);
        return <StatusBadge label={badge.label} tone={badge.tone} size="sm" />;
      },
    },
    {
      id: 'createdAt',
      header: 'Created',
      accessor: (row) => <span className="text-xs text-ink-secondary">{formatDateTime(row.createdAt)}</span>,
    },
    ...(canUpdateCompany
      ? [
          {
            id: 'actions',
            header: 'Lifecycle',
            align: 'right' as const,
            accessor: (row: CompanyView) => (
              <Button
                size="sm"
                variant="outline"
                isLoading={toggleStatusMutation.isPending}
                onClick={() => toggleStatusMutation.mutate(row)}
              >
                {row.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Tenant Companies"
        subtitle="Platform-wide directory of companies registered by Company Owners."
        badge={<StatusBadge label="Platform Oversight" tone="info" />}
        actions={
          <Button
            size="sm"
            variant="outline"
            leadingIcon={RefreshCw}
            onClick={() => void companiesQuery.refetch()}
          >
            Refresh
          </Button>
        }
      />

      {actionError && (
        <Alert tone="error" title="Could not update company status" description={actionError} />
      )}

      {companiesQuery.isError && (
        <Alert
          tone="error"
          title="Could not load platform companies"
          description={
            companiesQuery.error instanceof Error
              ? companiesQuery.error.message
              : 'Request failed.'
          }
        />
      )}

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="w-full max-w-xs">
            <TextInput
              value={search}
              placeholder="Search by code or name..."
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
            <Building2 className="h-3.5 w-3.5" />
            <span>{companiesQuery.data?.totalElements ?? 0} companies</span>
          </span>
        </div>

        <DataTable
          data={companiesQuery.data?.items ?? []}
          columns={columns}
          getRowKey={(row) => row.id}
          isLoading={companiesQuery.isLoading}
          emptyState={{
            title: 'No companies yet',
            description: 'Companies created by registered Company Owners will appear here.',
          }}
        />
      </Card>
    </div>
  );
}

