import type { ReactNode } from 'react';
import { Bell, Menu } from 'lucide-react';
import { cn } from '../../utils/cn';
import { IconButton } from '../ui/IconButton';
import { SearchInput } from '../ui/SearchInput';

export interface TopBarProps {
  onOpenMobileMenu: () => void;
  mobileMenuLabel?: string;
  leftSlot?: ReactNode;
  searchPlaceholder?: string;
  searchSlot?: ReactNode;
  unreadNotificationsCount?: number;
  notificationSlot?: ReactNode;
  profileSlot?: ReactNode;
  className?: string;
}

export function TopBar({
  onOpenMobileMenu,
  mobileMenuLabel = 'Open navigation menu',
  leftSlot,
  searchPlaceholder = 'Search workspace...',
  searchSlot,
  unreadNotificationsCount = 0,
  notificationSlot,
  profileSlot,
  className,
}: TopBarProps) {
  return (
    <header
      className={cn(
        'sticky top-0 z-[var(--z-header)] flex h-[var(--layout-header-height)] w-full items-center justify-between gap-3 border-b border-line-subtle bg-surface px-4 md:px-6',
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <IconButton
          icon={Menu}
          size="lg"
          variant="outline"
          aria-label={mobileMenuLabel}
          onClick={onOpenMobileMenu}
          className="lg:hidden"
        />
        {leftSlot}
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        <div className="hidden md:block w-52 lg:w-64">
          {searchSlot ?? (
            <SearchInput
              variant="pill"
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              readOnly
              title="Global workspace search is not enabled in v1"
              className="cursor-default bg-subtle/60"
            />
          )}
        </div>

        {notificationSlot ?? (
          <div className="relative inline-flex">
            <IconButton
              icon={Bell}
              variant="outline"
              aria-label="Notifications"
              tooltip="Notifications"
            />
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
    </header>
  );
}

