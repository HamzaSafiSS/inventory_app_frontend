import { useState } from 'react';
import { ChevronDown, type LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { Tooltip } from '../overlay/Tooltip';

export interface NavItemConfig {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: string | number;
}

export interface NavItemProps {
  item: NavItemConfig;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function NavItem({ item, collapsed = false, onNavigate }: NavItemProps) {
  const linkNode = (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      aria-label={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'relative flex min-h-[40px] items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors duration-150',
          collapsed && 'justify-center px-2',
          isActive
            ? 'bg-brand-tint font-semibold text-brand before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-xs before:bg-brand'
            : 'font-medium text-ink-secondary hover:bg-surface-hover hover:text-ink'
        )
      }
    >
      <Icon icon={item.icon} size="md" className="shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {!collapsed && item.badge !== undefined && (
        <span className="ml-auto inline-flex h-5 items-center rounded-pill bg-subtle px-1.5 text-[11px] font-semibold text-ink-secondary tabular-nums">
          {item.badge}
        </span>
      )}
    </NavLink>
  );

  if (collapsed) {
    return (
      <Tooltip content={item.label} placement="right" className="w-full justify-center">
        {linkNode}
      </Tooltip>
    );
  }

  return linkNode;
}

export interface NavGroupConfig {
  id: string;
  title: string;
  items: NavItemConfig[];
  defaultExpanded?: boolean;
}

export interface NavGroupProps {
  group: NavGroupConfig;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function NavGroup({ group, collapsed = false, onNavigate }: NavGroupProps) {
  const [expanded, setExpanded] = useState(group.defaultExpanded ?? true);

  if (group.items.length === 0) return null;

  return (
    <div className="flex flex-col gap-1">
      {!collapsed ? (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="flex items-center justify-between px-2.5 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-muted hover:text-ink"
        >
          <span>{group.title}</span>
          <Icon
            icon={ChevronDown}
            size="xs"
            className={cn('transition-transform duration-150', !expanded && '-rotate-90')}
          />
        </button>
      ) : (
        <div className="my-1 border-t border-line-subtle" aria-hidden="true" />
      )}

      {(collapsed || expanded) && (
        <ul className="flex flex-col gap-0.5 list-none p-0 m-0">
          {group.items.map((item) => (
            <li key={item.id}>
              <NavItem item={item} collapsed={collapsed} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

