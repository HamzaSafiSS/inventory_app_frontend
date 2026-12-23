import type { ReactNode } from 'react';
import { Drawer } from '../overlay/Drawer';
import { NavGroup, type NavGroupConfig } from './NavItem';

export interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  contextSlot?: ReactNode;
  groups: NavGroupConfig[];
  footerSlot?: ReactNode;
  navAriaLabel?: string;
}

export function MobileNavDrawer({
  open,
  onClose,
  title,
  description,
  contextSlot,
  groups,
  footerSlot,
  navAriaLabel = 'Mobile navigation',
}: MobileNavDrawerProps) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      side="left"
      size="sm"
      footer={footerSlot}
    >
      <div className="flex flex-col gap-4">
        {contextSlot && (
          <div className="rounded-md border border-line-subtle bg-subtle/60 p-3">
            {contextSlot}
          </div>
        )}
        <nav aria-label={navAriaLabel} className="flex flex-col gap-3">
          {groups.map((group) => (
            <NavGroup key={group.id} group={group} onNavigate={onClose} />
          ))}
        </nav>
      </div>
    </Drawer>
  );
}

