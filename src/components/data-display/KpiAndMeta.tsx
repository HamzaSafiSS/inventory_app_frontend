import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { Card } from '../layout/Card';

export interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const AVATAR_SIZE_CLASSES = {
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
} as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn(
          'shrink-0 rounded-full border border-line-subtle object-cover',
          AVATAR_SIZE_CLASSES[size],
          className
        )}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-brand-tint-border bg-brand-tint font-semibold text-brand select-none',
        AVATAR_SIZE_CLASSES[size],
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}

export interface KpiCardProps {
  label: string;
  value: ReactNode;
  meta?: ReactNode;
  icon?: LucideIcon;
  badge?: ReactNode;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}

export function KpiCard({
  label,
  value,
  meta,
  icon,
  badge,
  active = false,
  onClick,
  className,
}: KpiCardProps) {
  const content = (
    <Card
      interactive={Boolean(onClick)}
      className={cn(
        'flex flex-col gap-1.5 text-left',
        active && 'border-brand bg-brand-tint/40',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-ink-muted">{label}</span>
        {icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-tint text-brand">
            <Icon icon={icon} size="sm" />
          </span>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-kpi text-ink">{value}</span>
        {badge}
      </div>
      {meta && <div className="text-xs text-ink-secondary">{meta}</div>}
    </Card>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="w-full text-left rounded-lg">
        {content}
      </button>
    );
  }

  return content;
}

export interface SummaryStripProps {
  children: ReactNode;
  columns?: 3 | 4;
  className?: string;
}

export function SummaryStrip({
  children,
  columns = 4,
  className,
}: SummaryStripProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-4 md:grid-cols-2',
        columns === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4',
        className
      )}
    >
      {children}
    </div>
  );
}

export interface InfoListItem {
  label: string;
  value: ReactNode;
  mono?: boolean;
  numeric?: boolean;
}

export interface InfoListProps {
  items: InfoListItem[];
  columns?: 1 | 2 | 3;
  className?: string;
}

export function InfoList({ items, columns = 2, className }: InfoListProps) {
  return (
    <dl
      className={cn(
        'grid gap-3 m-0',
        columns === 1 && 'grid-cols-1',
        columns === 2 && 'grid-cols-1 sm:grid-cols-2',
        columns === 3 && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        className
      )}
    >
      {items.map((item, idx) => (
        <div key={`${item.label}-${idx}`} className="flex flex-col gap-0.5">
          <dt className="text-xs font-medium text-ink-muted">{item.label}</dt>
          <dd
            className={cn(
              'm-0 text-sm font-medium text-ink',
              item.mono && 'font-mono text-[13px]',
              item.numeric && 'tabular-nums'
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export interface TimelineEntry {
  id: string;
  title: string;
  timestamp: string;
  actor?: string;
  note?: string;
  badge?: ReactNode;
  tone?: 'brand' | 'success' | 'warning' | 'error' | 'neutral';
}

export interface TimelineProps {
  entries: TimelineEntry[];
  hideActor?: boolean;
  className?: string;
}

const TIMELINE_DOT: Record<NonNullable<TimelineEntry['tone']>, string> = {
  brand: 'bg-brand',
  success: 'bg-status-success-solid',
  warning: 'bg-status-warning-solid',
  error: 'bg-status-error-solid',
  neutral: 'bg-line-control',
};

export function Timeline({ entries, hideActor = false, className }: TimelineProps) {
  return (
    <ol className={cn('relative flex flex-col gap-4 border-l border-line-subtle pl-5 list-none m-0', className)}>
      {entries.map((entry) => (
        <li key={entry.id} className="relative">
          <span
            aria-hidden="true"
            className={cn(
              'absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-surface',
              TIMELINE_DOT[entry.tone ?? 'brand']
            )}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-ink">{entry.title}</span>
              {entry.badge}
            </div>
            <time className="text-xs text-ink-muted tabular-nums">{entry.timestamp}</time>
          </div>
          {!hideActor && entry.actor && (
            <p className="mt-0.5 text-xs text-ink-secondary">By {entry.actor}</p>
          )}
          {entry.note && <p className="mt-1 text-xs text-ink-secondary">{entry.note}</p>}
        </li>
      ))}
    </ol>
  );
}

export interface ActivityFeedItem {
  id: string;
  icon?: LucideIcon;
  summary: ReactNode;
  resourceId?: string;
  timestamp: string;
}

export interface ActivityFeedProps {
  items: ActivityFeedItem[];
  className?: string;
}

export function ActivityFeed({ items, className }: ActivityFeedProps) {
  return (
    <ul className={cn('divide-y divide-line-subtle list-none p-0 m-0', className)}>
      {items.map((item) => (
        <li key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
          <div className="flex min-w-0 items-start gap-2.5">
            {item.icon && (
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-subtle text-ink-secondary">
                <Icon icon={item.icon} size="xs" />
              </span>
            )}
            <div className="min-w-0">
              <div className="text-sm text-ink">{item.summary}</div>
              {item.resourceId && (
                <code className="mt-1 inline-block rounded-xs bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink-secondary">
                  {item.resourceId}
                </code>
              )}
            </div>
          </div>
          <time className="shrink-0 text-xs text-ink-muted tabular-nums">{item.timestamp}</time>
        </li>
      ))}
    </ul>
  );
}

