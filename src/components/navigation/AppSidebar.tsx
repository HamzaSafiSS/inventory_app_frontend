import type { ReactNode } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { NavGroup, type NavGroupConfig } from './NavItem';

export interface AppSidebarProps {
  brandSlot: ReactNode;
  contextSlot?: ReactNode;
  groups: NavGroupConfig[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  footerSlot?: ReactNode;
  ariaLabel?: string;
  className?: string;
}

export function AppSidebar({
  brandSlot,
  contextSlot,
  groups,
  collapsed,
  onToggleCollapse,
  footerSlot,
  ariaLabel = 'Primary navigation',
  className,
}: AppSidebarProps) {
  return (
    <aside
      data-collapsed={collapsed ? 'true' : 'false'}
      className={cn(
        'hidden lg:flex shrink-0 flex-col border-r border-line-subtle bg-surface transition-[width] duration-200',
        collapsed
          ? 'w-[var(--layout-sidebar-collapsed)]'
          : 'w-[var(--layout-sidebar-width)]',
        className
      )}
    >
      <div
        className={cn(
          'flex h-[var(--layout-header-height)] items-center border-b border-line-subtle px-3',
          collapsed ? 'justify-center' : 'justify-between px-4'
        )}
      >
        {brandSlot}
      </div>

      {!collapsed && contextSlot && (
        <div className="border-b border-line-subtle px-3 py-3">{contextSlot}</div>
      )}

      <nav aria-label={ariaLabel} className="flex-1 overflow-y-auto px-2.5 py-3 flex flex-col gap-3">
        {groups.map((group) => (
          <NavGroup key={group.id} group={group} collapsed={collapsed} />
        ))}
      </nav>

      <div className="border-t border-line-subtle p-2.5 flex flex-col gap-2">
        {!collapsed && footerSlot}
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={onToggleCollapse}
          className={cn(
            'flex min-h-[40px] w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink',
            collapsed && 'justify-center'
          )}
        >
          <Icon icon={collapsed ? PanelLeftOpen : PanelLeftClose} size="sm" />
          {!collapsed && <span>Collapse sidebar</span>}
        </button>
      </div>
    </aside>
  );
}

