import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, RotateCcw, XCircle } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, KpiCard, SummaryStrip, type DataTableColumn } from '../../components/data-display';
import { Alert, useToast } from '../../components/feedback';
import { Card } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { ConfirmationDialog } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { notificationService } from '../../services/notificationService';
import type {
  AdminNotificationView,
  BackgroundJobView,
  OutboxEventView,
} from '../../types/operations';
import { formatDateTime, formatQuantity } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

export function AdminMonitoringPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { companyId: activeCompanyId, hasPermission } = useActiveScope();

  const canNotifAdmin = hasPermission(PERMISSIONS.NOTIFICATION_MANAGE);
  const canJobView = hasPermission(PERMISSIONS.BACKGROUND_JOB_VIEW);
  const canJobManage = hasPermission(PERMISSIONS.BACKGROUND_JOB_MANAGE);

  const [tab, setTab] = useState(canJobView ? 'jobs' : canNotifAdmin ? 'delivery' : 'templates');
  const [jobStatusFilter, setJobStatusFilter] = useState('');
  const [retryTarget, setRetryTarget] = useState<BackgroundJobView | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BackgroundJobView | null>(null);

  const notifSummaryQuery = useQuery({
    queryKey: ['monitoring', 'notifSummary', activeCompanyId],
    queryFn: () => notificationService.getAdminNotificationSummary(),
    enabled: Boolean(activeCompanyId) && canNotifAdmin,
  });

  const notifLogsQuery = useQuery({
    queryKey: ['monitoring', 'notifLogs', activeCompanyId],
    queryFn: () => notificationService.listAdminNotifications({ size: 25 }),
    enabled: Boolean(activeCompanyId) && canNotifAdmin,
  });

  const jobSummaryQuery = useQuery({
    queryKey: ['monitoring', 'jobSummary', activeCompanyId],
    queryFn: () => notificationService.getBackgroundJobSummary(),
    enabled: Boolean(activeCompanyId) && canJobView,
  });

  const jobsQuery = useQuery({
    queryKey: ['monitoring', 'jobs', activeCompanyId, jobStatusFilter],
    queryFn: () =>
      notificationService.listBackgroundJobs({
        status: jobStatusFilter || undefined,
        size: 25,
      }),
    enabled: Boolean(activeCompanyId) && canJobView,
  });

  const outboxQuery = useQuery({
    queryKey: ['monitoring', 'outbox', activeCompanyId],
    queryFn: () => notificationService.listOutboxEvents({ size: 25 }),
    enabled: Boolean(activeCompanyId) && canJobView,
  });

  const retryMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      notificationService.retryBackgroundJob(id, reason),
    onSuccess: () => {
      setRetryTarget(null);
      pushToast({ title: 'Background job queued for retry', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['monitoring'] });
    },
    onError: (err) => {
      pushToast({ title: 'Retry failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      notificationService.cancelBackgroundJob(id, reason),
    onSuccess: () => {
      setCancelTarget(null);
      pushToast({ title: 'Background job cancelled', tone: 'warning' });
      void queryClient.invalidateQueries({ queryKey: ['monitoring'] });
    },
    onError: (err) => {
      pushToast({ title: 'Cancel failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const notifSummary = notifSummaryQuery.data;
  const notifLogs = notifLogsQuery.data?.items ?? [];
  const jobSummary = jobSummaryQuery.data;
  const jobs = jobsQuery.data?.items ?? [];
  const outboxEvents = outboxQuery.data?.items ?? [];
  const queryError =
    notifSummaryQuery.error ?? notifLogsQuery.error ?? jobSummaryQuery.error ?? jobsQuery.error ?? outboxQuery.error;

  const jobColumns: DataTableColumn<BackgroundJobView>[] = [
    {
      id: 'jobType',
      header: 'Job Type',
      accessor: (row) => (
        <div className="flex flex-col">
          <span className="font-mono text-xs font-semibold text-ink">{row.jobType}</span>
          <span className="text-xs text-ink-muted">
            Attempts: {row.attemptCount}/{row.maxAttempts}
          </span>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} />;
      },
    },
    {
      id: 'error',
      header: 'Last Error',
      accessor: (row) => (
        <span className="max-w-xs truncate text-xs text-status-error-text">{row.lastError ?? '—'}</span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Created',
      accessor: (row) => <span className="text-xs text-ink-muted">{formatDateTime(row.createdAt)}</span>,
    },
    {
      id: 'actions',
      header: 'Actions',
      accessor: (row) =>
        canJobManage ? (
          <div className="flex gap-1.5">
            {row.status === 'FAILED' && (
              <Button size="sm" variant="outline" leadingIcon={RotateCcw} onClick={() => setRetryTarget(row)}>
                Retry
              </Button>
            )}
            {(row.status === 'PENDING' || row.status === 'SCHEDULED' || row.status === 'RETRY_PENDING') && (
              <Button size="sm" variant="destructive" leadingIcon={XCircle} onClick={() => setCancelTarget(row)}>
                Cancel
              </Button>
            )}
          </div>
        ) : (
          <span className="text-xs text-ink-muted">Read only</span>
        ),
    },
  ];

  const notifColumns: DataTableColumn<AdminNotificationView>[] = [
    {
      id: 'subject',
      header: 'Notification',
      accessor: (row) => (
        <div className="flex flex-col">
          <span className="text-sm font-medium text-ink">{row.subject}</span>
          <span className="font-mono text-xs text-ink-muted">
            {row.channel} · {row.notificationType}
          </span>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} />;
      },
    },
    {
      id: 'attempts',
      header: 'Attempts / Error',
      accessor: (row) => (
        <span className="text-xs text-ink-secondary">
          {row.deliveryAttempts} {row.lastDeliveryError ? `· ${row.lastDeliveryError}` : ''}
        </span>
      ),
    },
    {
      id: 'createdAt',
      header: 'Created',
      accessor: (row) => <span className="text-xs text-ink-muted">{formatDateTime(row.createdAt)}</span>,
    },
  ];

  const outboxColumns: DataTableColumn<OutboxEventView>[] = [
    {
      id: 'eventType',
      header: 'Event',
      accessor: (row) => (
        <div className="flex flex-col">
          <span className="font-mono text-xs font-semibold text-ink">{row.eventType}</span>
          <span className="text-xs text-ink-muted">{row.aggregateType}</span>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} />;
      },
    },
    {
      id: 'attempts',
      header: 'Attempts',
      accessor: (row) => <span className="tabular-nums text-xs">{row.attemptCount}</span>,
    },
    {
      id: 'lastError',
      header: 'Last Error',
      accessor: (row) => <span className="text-xs text-status-error-text">{row.lastError ?? '—'}</span>,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="System Monitoring & Notifications"
        subtitle="Company-scoped background jobs, transactional outbox events, and notification delivery health."
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'System Monitoring' }]}
        className="mb-0"
        actions={
          <Button
            variant="outline"
            leadingIcon={RefreshCw}
            onClick={() => void queryClient.invalidateQueries({ queryKey: ['monitoring'] })}
          >
            Refresh
          </Button>
        }
      />

      {queryError && (
        <Alert
          tone="error"
          title="Could not load monitoring telemetry"
          description={normalizeApiError(queryError).message}
        />
      )}

      <SummaryStrip columns={4}>
        <KpiCard
          label="Pending / Active Jobs"
          value={
            jobSummary
              ? formatQuantity(
                  jobSummary.pendingJobs + jobSummary.scheduledJobs + jobSummary.processingJobs
                )
              : '—'
          }
        />
        <KpiCard
          label="Failed Jobs"
          value={jobSummary ? formatQuantity(jobSummary.failedJobs) : '—'}
        />
        <KpiCard
          label="Pending Outbox"
          value={jobSummary ? formatQuantity(jobSummary.pendingOutboxEvents) : '—'}
        />
        <KpiCard
          label="Failed Notifications"
          value={notifSummary ? formatQuantity(notifSummary.failedCount) : '—'}
        />
      </SummaryStrip>

      <Tabs
        activeId={tab}
        onChange={setTab}
        items={[
          ...(canJobView
            ? [
                {
                  id: 'jobs',
                  label: `Background Jobs (${jobs.length})`,
                  content: (
                    <div className="flex flex-col gap-4">
                      <div className="flex justify-end">
                        <Select
                          aria-label="Filter job status"
                          value={jobStatusFilter}
                          options={[
                            { value: '', label: 'All statuses' },
                            { value: 'PENDING', label: 'Pending' },
                            { value: 'PROCESSING', label: 'Processing' },
                            { value: 'RETRY_PENDING', label: 'Retry Pending' },
                            { value: 'COMPLETED', label: 'Completed' },
                            { value: 'FAILED', label: 'Failed' },
                            { value: 'CANCELLED', label: 'Cancelled' },
                          ]}
                          onChange={(e) => setJobStatusFilter(e.target.value)}
                        />
                      </div>
                      <DataTable
                        columns={jobColumns}
                        data={jobs}
                        getRowKey={(r) => r.id}
                        isLoading={jobsQuery.isLoading}
                        emptyState={{
                          title: 'No background jobs found',
                          description: 'Queued jobs appear here.',
                        }}
                      />
                    </div>
                  ),
                },
                {
                  id: 'outbox',
                  label: `Outbox Events (${outboxEvents.length})`,
                  content: (
                    <DataTable
                      columns={outboxColumns}
                      data={outboxEvents}
                      getRowKey={(r) => r.id}
                      isLoading={outboxQuery.isLoading}
                      emptyState={{
                        title: 'Outbox is clear',
                        description: 'All transactional events processed.',
                      }}
                    />
                  ),
                },
              ]
            : []),
          ...(canNotifAdmin
            ? [
                {
                  id: 'delivery',
                  label: `Notification Delivery Log (${notifLogs.length})`,
                  content: (
                    <DataTable
                      columns={notifColumns}
                      data={notifLogs}
                      getRowKey={(r) => r.id}
                      isLoading={notifLogsQuery.isLoading}
                      emptyState={{
                        title: 'No delivery logs found',
                        description: 'Company dispatch attempts appear here.',
                      }}
                    />
                  ),
                },
              ]
            : []),
          {
            id: 'templates',
            label: 'Notification Templates (GAP-09)',
            content: (
              <Card>
                <Alert
                  tone="info"
                  title="Notification template management deferred (GAP-09)"
                  description="Backend notification templates are currently defined in code/configuration; editable template management APIs are deferred from v1."
                />
              </Card>
            ),
          },
        ]}
      />

      <ConfirmationDialog
        open={Boolean(retryTarget)}
        onClose={() => setRetryTarget(null)}
        onConfirm={async (reason) => {
          if (retryTarget) await retryMutation.mutateAsync({ id: retryTarget.id, reason });
        }}
        variant="warning"
        isLoading={retryMutation.isPending}
        title="Retry Background Job"
        impactSummary={
          retryTarget ? `Re-queues job ${retryTarget.jobType} for asynchronous execution.` : ''
        }
        confirmLabel="Queue Retry"
      />

      <ConfirmationDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={async (reason) => {
          if (cancelTarget) await cancelMutation.mutateAsync({ id: cancelTarget.id, reason });
        }}
        variant="destructive"
        requireReason
        reasonLabel="Cancellation Reason"
        isLoading={cancelMutation.isPending}
        title="Cancel Background Job"
        impactSummary={
          cancelTarget ? `Cancels pending/scheduled job ${cancelTarget.jobType}.` : ''
        }
        confirmLabel="Cancel Job"
      />
    </div>
  );
}
