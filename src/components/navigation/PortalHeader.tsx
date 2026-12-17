import type { ReactNode } from 'react';
import { Bell, Menu } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { cn } from '../../utils/cn';
import { IconButton } from '../ui/IconButton';

export interface PortalNavItem {
  id: string;
  label: string;
  to: string;
  end?: boolean;
  excludePrefix?: string;
}

export interface PortalHeaderProps {
  brandName: string;
  brandEmblem?: ReactNode;
  navItems: PortalNavItem[];
  onOpenMobileMenu: () => void;
  unreadNotificationsCount?: number;
  notificationSlot?: ReactNode;
  profileSlot?: ReactNode;
}

export function PortalHeader({
  brandName,
  brandEmblem,
  navItems,
  onOpenMobileMenu,
  unreadNotificationsCount = 0,
  notificationSlot,
  profileSlot,
}: PortalHeaderProps) {
  const { pathname } = useLocation();
  return (
    <header className="sticky top-0 z-[var(--z-header)] h-[var(--layout-header-height)] w-full border-b border-line-subtle bg-surface">
      <div className="mx-auto flex h-full w-full max-w-[var(--layout-max-portal)] items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <IconButton
            icon={Menu}
            size="lg"
            variant="outline"
            aria-label="Open customer portal menu"
            onClick={onOpenMobileMenu}
            className="md:hidden shrink-0"
          />
          <Link to="/portal" className="flex items-center gap-2.5 font-semibold text-ink min-w-0">
            {brandEmblem}
            <span className="truncate text-base tracking-tight md:max-w-[190px] lg:max-w-none">
              {brandName}
            </span>
          </Link>
        </div>

        <nav aria-label="Customer portal navigation" className="hidden md:flex h-full items-center gap-4 lg:gap-6">
          {navItems.map((item) => {
            const matchesPath = item.end
              ? pathname === item.to
              : pathname === item.to || pathname.startsWith(`${item.to}/`);
            const effectiveActive =
              matchesPath && !(item.excludePrefix && pathname.startsWith(item.excludePrefix));
            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={effectiveActive ? 'page' : undefined}
                className={cn(
                  'inline-flex h-full items-center border-b-2 px-0.5 text-sm transition-colors whitespace-nowrap',
                  effectiveActive
                    ? 'border-brand font-semibold text-brand'
                    : 'border-transparent font-medium text-ink-secondary hover:text-ink'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {notificationSlot ?? (
            <div className="relative inline-flex">
              <Link
                to="/portal/notifications"
                aria-label="Portal notifications"
                className="inline-flex h-[var(--touch-target-min)] w-[var(--touch-target-min)] md:h-[var(--control-height-md)] md:w-[var(--control-height-md)] items-center justify-center rounded-md border border-line-strong bg-surface text-ink-secondary hover:bg-surface-hover hover:text-ink"
              >
                <Bell className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
              {unreadNotificationsCount > 0 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-pill bg-brand px-1 text-[10px] font-bold text-ink-inverse tabular-nums"
                >
                  {unreadNotificationsCount}
                </span>
              )}
            </div>
          )}
          {profileSlot}
        </div>
      </div>
    </header>
  );
}

export interface PortalFooterProps {
  brandName: string;
  links: Array<{ label: string; to: string }>;
  supportNotice?: string;
}

export function PortalFooter({
  brandName,
  links,
  supportNotice = 'Customer Portal — Isolated External Workspace',
}: PortalFooterProps) {
  return (
    <footer
      aria-label="Customer portal footer"
      className="mt-auto bg-surface-dark text-ink-inverse-muted"
    >
      <div className="mx-auto flex w-full max-w-[var(--layout-max-portal)] flex-col gap-4 px-4 py-6 text-xs md:flex-row md:items-center md:justify-between md:px-6">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-ink-inverse">{brandName}</span>
          <span>{supportNotice}</span>
        </div>

        <nav aria-label="Portal footer links" className="flex flex-wrap items-center gap-5">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-ink-inverse-muted transition-colors hover:text-ink-inverse hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

