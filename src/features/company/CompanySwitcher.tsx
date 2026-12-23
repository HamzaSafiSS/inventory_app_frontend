import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Building2, Check, ChevronDown, Loader2, Plus, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Icon } from '../../components/common/Icon';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Alert } from '../../components/feedback/Alert';
import { Popover } from '../../components/overlay/Popover';
import { SYSTEM_ROLES } from '../../config/permissions';
import { normalizeApiError } from '../../services/apiClient';
import { cn } from '../../utils/cn';
import { CreateCompanyAdministratorModal } from '../admin/CreateCompanyAdministratorModal';
import { useEmployeeAuth } from '../authentication/EmployeeAuthContext';

export interface CompanySwitcherProps {
  compact?: boolean;
  onSwitched?: () => void;
}

export function CompanySwitcher({ compact = false, onSwitched }: CompanySwitcherProps) {
  const { user, activeCompany, memberships, isSwitchingCompany, switchCompany } = useEmployeeAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [createAdminOpen, setCreateAdminOpen] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  if (!activeCompany) {
    return null;
  }

  const isCompanyAdministrator = activeCompany.roles.includes(
    SYSTEM_ROLES.COMPANY_ADMINISTRATOR
  );
  const isOwnerOrAdminDropdown = Boolean(user?.companyOwner) || isCompanyAdministrator;
  const hasOwnerActions = Boolean(user?.companyOwner);
  const activeMembership = memberships.find((m) => m.companyId === activeCompany.companyId);
  const isCurrentCompanyActive = activeMembership
    ? activeMembership.companyStatus === 'ACTIVE'
    : true;
  const ownedCompanies = memberships.filter(
    (m) =>
      m.companyStatus === 'ACTIVE' &&
      m.membershipStatus === 'ACTIVE' &&
      m.roles.includes(SYSTEM_ROLES.COMPANY_OWNER)
  );
  const canCreateCompanyAdmin =
    Boolean(user?.companyOwner) &&
    (ownedCompanies.length > 0 || activeCompany.roles.includes(SYSTEM_ROLES.COMPANY_OWNER));

  const handleSwitch = async (companyId: string) => {
    if (companyId === activeCompany.companyId || isSwitchingCompany) {
      setOpen(false);
      return;
    }

    setSwitchError(null);
    try {
      await switchCompany(companyId);
      setOpen(false);
      onSwitched?.();
    } catch (error) {
      setSwitchError(normalizeApiError(error).message);
    }
  };

  return (
    <>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setSwitchError(null);
        }}
        align="start"
        widthClassName="w-80 max-w-[calc(100vw-2rem)]"
        trigger={
          <button
            type="button"
            aria-label="Switch active company"
            disabled={isSwitchingCompany}
            className={cn(
              'inline-flex items-center justify-between gap-2 rounded-md border border-line-subtle bg-surface px-2.5 py-1.5 text-left text-xs font-medium text-ink transition-colors hover:bg-surface-hover',
              compact ? 'w-full' : 'min-h-[var(--control-height-sm)] max-w-[240px]'
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              {isSwitchingCompany ? (
                <Icon icon={Loader2} size="xs" className="animate-spin text-brand" />
              ) : (
                <Icon icon={Building2} size="xs" className="text-brand" />
              )}
              <span className="truncate font-semibold">{activeCompany.companyName}</span>
            </span>
            <Icon icon={ChevronDown} size="xs" className="shrink-0 text-ink-muted" />
          </button>
        }
      >
        <div className="flex flex-col gap-2.5">
          <div className={cn(hasOwnerActions && 'border-b border-line-subtle pb-2')}>
            {isCurrentCompanyActive && (
              <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted">
                Active Company
              </p>
            )}
            <p className={cn('text-sm font-semibold text-ink', isCurrentCompanyActive && 'mt-0.5')}>
              {activeCompany.companyName}
            </p>
            {!isOwnerOrAdminDropdown && (
              <div className="mt-1 flex flex-wrap gap-1">
                {activeCompany.roles.map((role) => (
                  <StatusBadge key={role} size="sm" label={role} tone="info" />
                ))}
              </div>
            )}
          </div>

          {!isOwnerOrAdminDropdown && switchError && (
            <Alert tone="error" title="Switch failed" description={switchError} />
          )}

          {!isOwnerOrAdminDropdown && (
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted">
                Authorized Memberships ({memberships.length})
              </span>
              {memberships.length === 0 ? (
                <p className="py-2 text-xs text-ink-muted">No active company memberships found.</p>
              ) : (
                memberships.map((membership) => {
                  const isActive = membership.companyId === activeCompany.companyId;
                  const isEligible =
                    membership.membershipStatus === 'ACTIVE' && membership.companyStatus === 'ACTIVE';

                  return (
                    <button
                      key={membership.membershipId}
                      type="button"
                      disabled={!isEligible || isSwitchingCompany}
                      onClick={() => void handleSwitch(membership.companyId)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors',
                        isActive
                          ? 'bg-brand-tint font-semibold text-brand'
                          : 'text-ink hover:bg-surface-hover',
                        (!isEligible || isSwitchingCompany) && 'cursor-not-allowed opacity-50'
                      )}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">{membership.companyName}</div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-muted">
                          <span className="font-mono">{membership.companyCode}</span>
                          <span>·</span>
                          <span>{membership.roles.join(', ')}</span>
                        </div>
                      </div>
                      {isActive && <Icon icon={Check} size="sm" className="shrink-0 text-brand" />}
                    </button>
                  );
                })
              )}
            </div>
          )}

          {user?.companyOwner && (
            <div className="flex flex-col gap-1">
              {canCreateCompanyAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setCreateAdminOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-semibold text-brand transition-colors hover:bg-brand-tint"
                >
                  <Icon icon={ShieldCheck} size="xs" />
                  <span>Create Company Administrator</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('/companies/new');
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-semibold text-brand transition-colors hover:bg-brand-tint"
              >
                <Icon icon={Plus} size="xs" />
                <span>Create New Company</span>
              </button>
            </div>
          )}
        </div>
      </Popover>

      <CreateCompanyAdministratorModal
        open={createAdminOpen}
        onClose={() => setCreateAdminOpen(false)}
        defaultCompanyId={activeCompany.companyId}
        onCreated={(_created, targetCompanyId) => {
          void queryClient.invalidateQueries({
            queryKey: ['company-users', 'list', targetCompanyId],
          });
        }}
      />
    </>
  );
}

