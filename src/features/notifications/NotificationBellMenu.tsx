import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router';
import { Icon } from '../../components/common/Icon';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Popover } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { PERMISSIONS } from '../../config/permissions';
import { notificationService } from '../../services/notificationService';
import { formatDateTime } from '../../utils/formatters';
import { useEmployeeAuth } from '../authentication/EmployeeAuthContext';

export function NotificationBellMenu() {
  const queryClient = useQueryClient();
  const { activeCompany, hasPermission } = useEmployeeAuth();
  const activeCompanyId = activeCompany?.companyId ?? null;
  const canView = hasPermission(PERMISSIONS.NOTIFICATION_VIEW);

  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const notificationsQuery = useQuery({
    queryKey: ['notifications', 'bell', activeCompanyId],
    queryFn: () => notificationService.listMyNotifications({ unreadOnly: true, size: 6 }),
    enabled: Boolean(activeCompanyId) && canView,
  });

  if (!canView) {
    return null;
  }

  const items = notificationsQuery.data?.items ?? [];
  const unreadCount = notificationsQuery.data?.totalElements ?? 0;

  const handleMarkAllRead = async () => {
    setBusy(true);
    try {
      await notificationService.markAllRead();
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) void notificationsQuery.refetch();
      }}
      align="end"
      ariaLabel="Operational alerts"
      trigger={
        <Button
          variant="ghost"
          size="sm"
          className="relative min-h-11 min-w-11 md:min-h-10 md:min-w-10"
          aria-label={`Notifications (${unreadCount} unread)`}
        >
          <Icon icon={Bell} size="md" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute right-1 top-1 rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-semibold leading-none text-ink-inverse tabular-nums"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      }
    >
      <div className="flex w-72 flex-col gap-3">
        <div className="flex items-center justify-between border-b border-line-subtle pb-2">
          <span className="text-sm font-semibold text-ink">Operational Alerts</span>
          {unreadCount > 0 && (
            <Button
              size="sm"
              variant="ghost"
              isLoading={busy}
              leadingIcon={CheckCheck}
              onClick={() => void handleMarkAllRead()}
            >
              Mark all read
            </Button>
          )}
        </div>

        {items.length === 0 ? (
          <p className="m-0 py-3 text-center text-xs text-ink-muted">No unread notifications.</p>
        ) : (
          <ul className="m-0 flex max-h-64 list-none flex-col gap-2 overflow-y-auto p-0">
            {items.map((n) => (
              <li key={n.id} className="rounded-sm bg-subtle p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink">{n.subject}</span>
                  <StatusBadge label="Unread" tone="info" />
                </div>
                <p className="m-0 mt-1 line-clamp-2 text-xs text-ink-secondary">{n.body}</p>
                <span className="mt-1 block text-[11px] text-ink-muted">{formatDateTime(n.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center justify-between border-t border-line-subtle pt-2 text-xs">
          <Link
            to="/notifications"
            className="font-medium text-brand hover:underline"
            onClick={() => setOpen(false)}
          >
            Open Inbox
          </Link>
          <Link
            to="/notifications/preferences"
            className="text-ink-secondary hover:underline"
            onClick={() => setOpen(false)}
          >
            Preferences
          </Link>
        </div>
      </div>
    </Popover>
  );
}
