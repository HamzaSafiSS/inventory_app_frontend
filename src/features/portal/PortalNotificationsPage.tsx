import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Eye, Lock, SlidersHorizontal } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { InfoList, Pagination } from '../../components/data-display';
import {
  Alert,
  EmptyState,
  ErrorState,
  Skeleton,
  useToast,
} from '../../components/feedback';
import { Card } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { Drawer } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Switch } from '../../components/ui/Switch';
import { normalizeApiError } from '../../services/apiClient';
import { portalService } from '../../services/portalService';
import type { NotificationPreferenceItem } from '../../types/operations';
import { formatDateTime } from '../../utils/formatters';
import { usePortalAuth } from '../authentication/PortalAuthContext';
import { buildLinkedScopeKey, resolvePortalErrorKind } from './portalUtils';

export function PortalNotificationsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { account, linkedCompanies } = usePortalAuth();
  const linkedScopeKey = buildLinkedScopeKey(linkedCompanies);

  const isPrefsRoute = location.pathname.includes('/preferences');

  const [tab, setTab] = useState(isPrefsRoute ? 'preferences' : 'inbox');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [channelFilter, setChannelFilter] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [selectedNotificationId, setSelectedNotificationId] = useState<string | null>(null);
  const [prefOverrides, setPrefOverrides] = useState<Record<string, boolean>>({});

  const inboxQuery = useQuery({
    queryKey: [
      'portal',
      'notifications',
      'inbox',
      account?.id,
      linkedScopeKey,
      unreadOnly,
      channelFilter,
      page,
      size,
    ],
    queryFn: () =>
      portalService.listPortalNotifications({
        unreadOnly: unreadOnly || undefined,
        channel: channelFilter || undefined,
        page,
        size,
      }),
    enabled: Boolean(account?.id),
  });

  const detailQuery = useQuery({
    queryKey: ['portal', 'notifications', 'detail', account?.id, linkedScopeKey, selectedNotificationId],
    queryFn: () => portalService.getPortalNotification(selectedNotificationId!),
    enabled: Boolean(account?.id) && Boolean(selectedNotificationId),
  });

  const prefsQuery = useQuery({
    queryKey: ['portal', 'notifications', 'preferences', account?.id, linkedScopeKey],
    queryFn: () => portalService.getPortalNotificationPreferences(),
    enabled: Boolean(account?.id),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => portalService.markPortalNotificationRead(id),
    onSuccess: () => {
      pushToast({ title: 'Notification marked as read', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['portal', 'notifications'] });
    },
    onError: (err) => {
      pushToast({
        title: 'Could not mark notification read',
        message: normalizeApiError(err).message,
        tone: 'error',
      });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => portalService.markAllPortalNotificationsRead(),
    onSuccess: (updatedCount) => {
      pushToast({ title: `${updatedCount} notification(s) marked read`, tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['portal', 'notifications'] });
    },
    onError: (err) => {
      pushToast({
        title: 'Action failed',
        message: normalizeApiError(err).message,
        tone: 'error',
      });
    },
  });

  const savePrefsMutation = useMutation({
    mutationFn: (items: NotificationPreferenceItem[]) =>
      portalService.updatePortalNotificationPreferences(
        items.map((p) => ({
          notificationType: p.notificationType,
          channel: p.channel,
          enabled: p.mandatory
            ? true
            : (prefOverrides[`${p.notificationType}:${p.channel}`] ?? p.enabled),
        }))
      ),
    onSuccess: () => {
      setPrefOverrides({});
      pushToast({ title: 'Notification preferences saved', tone: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['portal', 'notifications', 'preferences'] });
    },
    onError: (err) => {
      pushToast({
        title: 'Could not save preferences',
        message: normalizeApiError(err).message,
        tone: 'error',
      });
    },
  });

  const notifications = inboxQuery.data?.items ?? [];
  const totalElements = inboxQuery.data?.totalElements ?? 0;
  const totalPages = Math.max(1, inboxQuery.data?.totalPages ?? 1);
  const preferences = prefsQuery.data?.preferences ?? [];
  const detail = detailQuery.data;

  const isOrderRelated =
    detail?.relatedEntityId &&
    detail.relatedEntityType &&
    detail.relatedEntityType.toUpperCase().includes('ORDER');

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Notifications"
        subtitle="Order confirmations, shipment milestones, and customer channel preferences."
        breadcrumbs={[
          { label: 'Overview', to: '/portal' },
          { label: 'Notifications' },
        ]}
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
                setTab(next);
                navigate(
                  next === 'preferences'
                    ? '/portal/notifications/preferences'
                    : '/portal/notifications'
                );
              }}
            >
              {tab === 'inbox' ? 'Preferences' : 'Back to Inbox'}
            </Button>
          </div>
        }
      />

      <Tabs
        activeId={tab}
        onChange={(nextTab) => {
          setTab(nextTab);
          navigate(
            nextTab === 'preferences'
              ? '/portal/notifications/preferences'
              : '/portal/notifications'
          );
        }}
        items={[
          {
            id: 'inbox',
            label: `Inbox (${totalElements})`,
            content: (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Select
                    aria-label="Filter notifications by read status"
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
                  <Select
                    aria-label="Filter notifications by channel"
                    value={channelFilter}
                    options={[
                      { value: '', label: 'All channels' },
                      { value: 'IN_APP', label: 'In-App' },
                      { value: 'EMAIL', label: 'Email' },
                    ]}
                    onChange={(e) => {
                      setChannelFilter(e.target.value);
                      setPage(0);
                    }}
                  />
                </div>

                {inboxQuery.isError ? (
                  <ErrorState
                    kind={resolvePortalErrorKind(inboxQuery.error)}
                    title="Could not load notifications"
                    description={normalizeApiError(inboxQuery.error).message}
                    correlationId={normalizeApiError(inboxQuery.error).correlationId}
                    onRetry={() => void inboxQuery.refetch()}
                  />
                ) : inboxQuery.isLoading ? (
                  <Skeleton variant="card" rows={3} />
                ) : notifications.length === 0 ? (
                  <EmptyState
                    icon={Bell}
                    title="No notifications"
                    description="Order confirmations and delivery updates will appear here."
                  />
                ) : (
                  <div className="flex flex-col gap-3">
                    {notifications.map((n) => (
                      <Card
                        key={n.id}
                        className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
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
                          <p className="mt-1 mb-1 text-sm text-ink-secondary">{n.body}</p>
                          <span className="text-xs text-ink-muted">
                            {formatDateTime(n.createdAt)}
                          </span>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            leadingIcon={Eye}
                            onClick={() => setSelectedNotificationId(n.id)}
                          >
                            Details
                          </Button>
                          {!n.readAt && (
                            <Button
                              size="sm"
                              variant="secondary"
                              isLoading={markReadMutation.isPending}
                              onClick={() => markReadMutation.mutate(n.id)}
                            >
                              Mark Read
                            </Button>
                          )}
                        </div>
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
            label: 'Notification Preferences',
            content: (
              <div className="flex flex-col gap-4">
                <Alert
                  tone="info"
                  title="Customer notification preferences"
                  description="Manage optional notification channels for your portal account. Mandatory order and security notices remain enabled."
                />

                {prefsQuery.isError ? (
                  <ErrorState
                    kind={resolvePortalErrorKind(prefsQuery.error)}
                    title="Could not load preferences"
                    description={normalizeApiError(prefsQuery.error).message}
                    onRetry={() => void prefsQuery.refetch()}
                  />
                ) : prefsQuery.isLoading ? (
                  <Skeleton variant="card" rows={3} />
                ) : preferences.length === 0 ? (
                  <EmptyState
                    title="No configurable preferences"
                    description="Customer notification preference rules will appear here once configured."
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
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-ink">
                              {pref.notificationType}
                            </span>
                            <StatusBadge size="sm" label={pref.channel} tone="neutral" />
                            {pref.mandatory && (
                              <span className="inline-flex items-center gap-1 rounded-sm bg-brand-tint px-2 py-0.5 text-[11px] font-medium text-brand">
                                <Lock className="h-3 w-3" aria-hidden="true" />
                                Mandatory
                              </span>
                            )}
                          </div>
                          <Switch
                            aria-label={`${pref.notificationType} ${pref.channel}`}
                            checked={checked}
                            locked={pref.mandatory}
                            onCheckedChange={(nextChecked) =>
                              setPrefOverrides((prev) => ({
                                ...prev,
                                [key]: nextChecked,
                              }))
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

      <Drawer
        open={Boolean(selectedNotificationId)}
        onClose={() => setSelectedNotificationId(null)}
        title={detail?.subject ?? 'Notification Details'}
        description={detail ? `${detail.channel} · ${detail.notificationType}` : undefined}
        footer={
          detail ? (
            <div className="flex flex-wrap justify-end gap-2">
              {isOrderRelated && (
                <Button
                  variant="outline"
                  onClick={() => {
                    const orderId = detail.relatedEntityId;
                    setSelectedNotificationId(null);
                    navigate(`/portal/orders/${orderId}`);
                  }}
                >
                  View Related Order
                </Button>
              )}
              {!detail.readAt && (
                <Button
                  isLoading={markReadMutation.isPending}
                  onClick={() => markReadMutation.mutate(detail.id)}
                >
                  Mark Read
                </Button>
              )}
            </div>
          ) : undefined
        }
      >
        {detailQuery.isLoading ? (
          <Skeleton variant="text" rows={4} />
        ) : detailQuery.isError ? (
          <ErrorState
            kind={resolvePortalErrorKind(detailQuery.error)}
            title="Could not load notification details"
            description={normalizeApiError(detailQuery.error).message}
          />
        ) : (
          detail && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  label={detail.readAt ? 'Read' : 'Unread'}
                  tone={detail.readAt ? 'neutral' : 'info'}
                />
                <StatusBadge label={detail.channel} tone="neutral" />
              </div>

              <p className="m-0 rounded-md border border-line-subtle bg-subtle/40 p-3 text-sm text-ink">
                {detail.body}
              </p>

              <InfoList
                columns={1}
                items={[
                  { label: 'Notification Type', value: detail.notificationType, mono: true },
                  { label: 'Created At', value: formatDateTime(detail.createdAt) },
                  {
                    label: 'Read At',
                    value: detail.readAt ? formatDateTime(detail.readAt) : 'Unread',
                  },
                ]}
              />
            </div>
          )
        )}
      </Drawer>
    </div>
  );
}
