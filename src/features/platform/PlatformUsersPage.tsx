import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw, Users } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, type DataTableColumn } from '../../components/data-display';
import { Alert } from '../../components/feedback/Alert';
import { Card } from '../../components/layout/Card';
import { Button } from '../../components/ui/Button';
import { TextInput } from '../../components/ui/TextInput';
import { companyService } from '../../services/companyService';
import type { PlatformUserView } from '../../types/auth';
import { formatDateTime } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function PlatformUsersPage() {
  const [search, setSearch] = useState('');

  const usersQuery = useQuery({
    queryKey: ['platform', 'users', search],
    queryFn: () =>
      companyService.listPlatformUsers({
        search: search.trim() || undefined,
        size: 50,
      }),
  });

  const columns: DataTableColumn<PlatformUserView>[] = [
    {
      id: 'fullName',
      header: 'User',
      accessor: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.fullName}</p>
          <p className="truncate text-xs text-ink-muted">{row.email}</p>
        </div>
      ),
    },
    {
      id: 'role',
      header: 'Platform Role',
      accessor: (row) =>
        row.superAdmin ? (
          <StatusBadge label="SUPER_ADMINISTRATOR" tone="info" size="sm" />
        ) : (
          <StatusBadge label="INTERNAL_USER" tone="neutral" size="sm" />
        ),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const badge = getStatusBadgeMeta(row.accountStatus);
        return <StatusBadge label={badge.label} tone={badge.tone} size="sm" />;
      },
    },
    {
      id: 'lastLogin',
      header: 'Last Login',
      accessor: (row) => (
        <span className="text-xs text-ink-secondary">
          {row.lastLoginAt ? formatDateTime(row.lastLoginAt) : 'Never'}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Created',
      accessor: (row) => (
        <span className="text-xs text-ink-secondary">{formatDateTime(row.createdAt)}</span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Platform Users"
        subtitle="Global internal users and Super Administrator accounts."
        badge={<StatusBadge label="Platform Directory" tone="neutral" />}
        actions={
          <Button
            size="sm"
            variant="outline"
            leadingIcon={RefreshCw}
            onClick={() => void usersQuery.refetch()}
          >
            Refresh
          </Button>
        }
      />

      {usersQuery.isError && (
        <Alert
          tone="error"
          title="Could not load platform users"
          description={
            usersQuery.error instanceof Error ? usersQuery.error.message : 'Request failed.'
          }
        />
      )}

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="w-full max-w-xs">
            <TextInput
              value={search}
              placeholder="Search by name or email..."
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
            <Users className="h-3.5 w-3.5" />
            <span>{usersQuery.data?.totalElements ?? 0} users</span>
          </span>
        </div>

        <DataTable
          data={usersQuery.data?.items ?? []}
          columns={columns}
          getRowKey={(row) => row.id}
          isLoading={usersQuery.isLoading}
          emptyState={{
            title: 'No users found',
            description: 'Registered owners, employees, and administrators appear here.',
          }}
        />
      </Card>
    </div>
  );
}

