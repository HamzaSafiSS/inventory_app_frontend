import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Lock, SlidersHorizontal } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { Icon } from '../../components/common/Icon';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Pagination } from '../../components/data-display';
import { Alert, EmptyState, useToast } from '../../components/feedback';
import { Card } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Switch } from '../../components/ui/Switch';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { notificationService } from '../../services/notificationService';
import type { NotificationPreferenceItem } from '../../types/operations';
import { formatDateTime } from '../../utils/formatters';

export function NotificationsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { companyId: activeCompanyId, hasPermission } = useActiveScope();

  const canView = hasPermission(PERMISSIONS.NOTIFICATION_VIEW);
  const tab = location.pathname.includes('/preferences') ? 'preferences' : 'inbox';
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [prefOverrides, setPrefOverrides] = useState<Record<string, boolean>>({});

  const inboxQuery = useQuery({
    queryKey: ['notifications', 'inbox', activeCompanyId, unreadOnly, page, size],
    queryFn: () =>
      notificationService.listMyNotifications({
        unreadOnly: unreadOnly || undefined,
        page,
        size,
      }),
    enabled: Boolean(activeCompanyId) && canView,
  });

  const prefsQuery = useQuery({
    queryKey: ['notifications', 'preferences', activeCompanyId],
    queryFn: () => notificationService.getPreferences(),
    enabled: Boolean(activeCompanyId) && canView,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onSuccess: () => {
      pushToast({ title: 'Marked as read', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => {
      pushToast({ title: 'Action failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: (updatedCount) => {
      pushToast({ title: `${updatedCount} notifications marked read`, tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => {
      pushToast({ title: 'Action failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const savePrefsMutation = useMutation({
    mutationFn: (items: NotificationPreferenceItem[]) =>
      notificationService.updatePreferences(
        items.map((p) => ({
          notificationType: p.notificationType,
          channel: p.channel,
          enabled: p.mandatory ? true : prefOverrides[`${p.notificationType}:${p.channel}`] ?? p.enabled,
        }))
      ),
    onSuccess: () => {
      setPrefOverrides({});
      pushToast({ title: 'Notification preferences saved', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['notifications', 'preferences'] });
    },
    onError: (err) => {
      pushToast({ title: 'Save failed', message: normalizeApiError(err).message, tone: 'error' });
    },
  });

  const notifications = inboxQuery.data?.items ?? [];
  const totalElements = inboxQuery.data?.totalElements ?? 0;
  const totalPages = Math.max(1, inboxQuery.data?.totalPages ?? 1);
  const preferences = prefsQuery.data?.preferences ?? [];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Notifications & Preferences"
        subtitle="Employee inbox and per-channel notification controls."
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Notifications' }]}
        className="mb-0"
        actions={
          <div className="flex flex-wrap gap-2">
            {tab === 'inbox' && (
              <Button
                variant="outline"
                leadingIcon={CheckCheck}
                isLoading={markAllReadMutation.isPending}
                onClick={() => markAllReadMutation.mutate()}
              >
                Mark All Read
              </Button>
            )}
            <Button
              variant="ghost"
              leadingIcon={SlidersHorizontal}
              onClick={() => {
                const next = tab === 'inbox' ? 'preferences' : 'inbox';
                navigate(next === 'preferences' ? '/notifications/preferences' : '/notifications');
              }}
            >
              {tab === 'inbox' ? 'Preferences' : 'Back to Inbox'}
            </Button>
          </div>
        }
      />

      <Tabs
        activeId={tab}
        onChange={(nextTab) =>
          navigate(nextTab === 'preferences' ? '/notifications/preferences' : '/notifications')
        }
        items={[
          {
            id: 'inbox',
            label: `Inbox (${totalElements})`,
            content: (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Select
                    aria-label="Filter notifications"
                    value={unreadOnly ? 'unread' : 'all'}
                    options={[
                      { value: 'all', label: 'All notifications' },
                      { value: 'unread', label: 'Unread only' },
                    ]}
                    onChange={(e) => {
                      setUnreadOnly(e.target.value === 'unread');
                      setPage(0);
                    }}
                  />
                </div>

                {inboxQuery.isError && (
                  <Alert
                    tone="error"
                    title="Could not load inbox"
                    description={normalizeApiError(inboxQuery.error).message}
                  />
                )}

                {inboxQuery.isLoading ? (
                  <Card>
                    <p className="m-0 text-sm text-ink-muted">Loading notifications...</p>
                  </Card>
                ) : notifications.length === 0 ? (
                  <EmptyState
                    icon={Bell}
                    title="No notifications"
                    description="Operational alerts and order events appear here."
                  />
                ) : (
                  <div className="flex flex-col gap-3">
                    {notifications.map((n) => (
                      <Card key={n.id} className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-ink">{n.subject}</span>
                            <StatusBadge
                              label={n.readAt ? 'Read' : 'Unread'}
                              tone={n.readAt ? 'neutral' : 'info'}
                            />
                            <span className="rounded-sm bg-subtle px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                              {n.channel} · {n.notificationType}
                            </span>
                          </div>
                          <p className="m-0 text-sm text-ink-secondary">{n.body}</p>
                          <span className="text-xs text-ink-muted">{formatDateTime(n.createdAt)}</span>
                        </div>
                        {!n.readAt && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => markReadMutation.mutate(n.id)}
                          >
                            Mark Read
                          </Button>
                        )}
                      </Card>
                    ))}
                  </div>
                )}

                <Pagination
                  page={page}
                  size={size}
                  totalElements={totalElements}
                  totalPages={totalPages}
                  onPageChange={setPage}
                  onSizeChange={(next) => {
                    setSize(next);
                    setPage(0);
                  }}
                />
              </div>
            ),
          },
          {
            id: 'preferences',
            label: 'Channel Preferences',
            content: (
              <div className="flex flex-col gap-4">
                <Alert
                  tone="info"
                  title="Mandatory compliance alerts"
                  description="Critical operational notifications marked Mandatory remain locked ON per company security rules."
                />
                {prefsQuery.isLoading ? (
                  <Card>
                    <p className="m-0 text-sm text-ink-muted">Loading preferences...</p>
                  </Card>
                ) : preferences.length === 0 ? (
                  <EmptyState
                    title="No preference rules configured"
                    description="Preferences appear once notification policies are seeded for your company."
                  />
                ) : (
                  <Card className="flex flex-col gap-3">
                    {preferences.map((pref) => {
                      const key = `${pref.notificationType}:${pref.channel}`;
                      const checked = pref.mandatory ? true : (prefOverrides[key] ?? pref.enabled);
                      return (
                        <div
                          key={key}
                          className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle pb-3 last:border-b-0 last:pb-0"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-ink">
                              {pref.notificationType.replaceAll('_', ' ')}
                            </span>
                            <span className="rounded-sm bg-subtle px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                              {pref.channel}
                            </span>
                            {pref.mandatory && (
                              <span className="inline-flex items-center gap-1 rounded-sm bg-status-warning-bg px-2 py-0.5 text-[11px] font-medium text-status-warning-text">
                                <Icon icon={Lock} size="xs" /> Mandatory
                              </span>
                            )}
                          </div>
                          <Switch
                            checked={checked}
                            disabled={pref.mandatory}
                            locked={pref.mandatory}
                            aria-label={`Toggle ${pref.notificationType} on ${pref.channel}`}
                            onCheckedChange={(nextChecked) =>
                              setPrefOverrides((prev) => ({ ...prev, [key]: nextChecked }))
                            }
                          />
                        </div>
                      );
                    })}
                    <div className="flex justify-end pt-2">
                      <Button
                        isLoading={savePrefsMutation.isPending}
                        onClick={() => savePrefsMutation.mutate(preferences)}
                      >
                        Save Preferences
                      </Button>
                    </div>
                  </Card>
                )}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
