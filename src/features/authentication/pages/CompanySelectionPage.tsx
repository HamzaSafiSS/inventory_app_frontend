import { useMemo, useState } from 'react';
import { ArrowRight, Building2, LogOut, Plus, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { Icon } from '../../../components/common/Icon';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { Alert } from '../../../components/feedback/Alert';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { Button } from '../../../components/ui/Button';
import { SYSTEM_ROLES } from '../../../config/permissions';
import { AuthLayout } from '../../../layouts/AuthLayout';
import { normalizeApiError } from '../../../services/apiClient';
import { CreateCompanyAdministratorModal } from '../../admin/CreateCompanyAdministratorModal';
import { useEmployeeAuth } from '../EmployeeAuthContext';

export function CompanySelectionPage() {
  const { user, memberships, activeCompany, switchCompany, logout } = useEmployeeAuth();
  const navigate = useNavigate();
  const [selectingCompanyId, setSelectingCompanyId] = useState<string | null>(null);
  const [assignAdminCompanyId, setAssignAdminCompanyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ownedCompanies = useMemo(
    () =>
      memberships.filter(
        (m) =>
          m.companyStatus === 'ACTIVE' &&
          m.membershipStatus === 'ACTIVE' &&
          m.roles.includes(SYSTEM_ROLES.COMPANY_OWNER)
      ),
    [memberships]
  );

  const handleSelectCompany = async (companyId: string) => {
    setError(null);
    setSelectingCompanyId(companyId);
    try {
      await switchCompany(companyId);
      navigate('/', { replace: true });
    } catch (err) {
      setError(normalizeApiError(err).message);
    } finally {
      setSelectingCompanyId(null);
    }
  };

  return (
    <AuthLayout
      variant="employee"
      title="Select Active Company"
      subtitle={
        user
          ? `Signed in as ${user.fullName} (${user.email})`
          : 'Choose the company workspace to enter'
      }
      footer={
        <Button variant="ghost" size="sm" leadingIcon={LogOut} onClick={() => void logout()}>
          Sign Out
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <Alert tone="error" title="Could not switch company" description={error} />}

        {memberships.length === 0 ? (
          <EmptyState
            icon={Building2}
            tone="warning"
            title="No active company memberships"
            description={
              user?.companyOwner
                ? 'Your Company Owner account does not have a company yet. Create your first company to begin.'
                : 'Your account does not hold an active membership in any company. Contact a Company Administrator for an invitation.'
            }
            action={
              user?.companyOwner ? (
                <Link
                  to="/companies/new"
                  className="inline-flex min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)] items-center justify-center gap-1.5 rounded-md bg-brand px-4 text-sm font-medium text-ink-inverse hover:bg-brand-hover"
                >
                  <Icon icon={Plus} size="xs" />
                  <span>Create Company</span>
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="flex flex-col gap-2.5">
            {memberships.map((membership) => {
              const isSelecting = selectingCompanyId === membership.companyId;
              const isCurrent = activeCompany?.companyId === membership.companyId;
              const isInactive =
                membership.membershipStatus !== 'ACTIVE' || membership.companyStatus !== 'ACTIVE';

              return (
                <div
                  key={membership.membershipId}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line-subtle bg-surface p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-ink">
                        {membership.companyName}
                      </span>
                      <code className="rounded-xs bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink-secondary">
                        {membership.companyCode}
                      </code>
                      {isCurrent && <StatusBadge size="sm" label="Active" tone="success" />}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {membership.roles.map((role) => (
                        <StatusBadge key={role} size="sm" label={role} tone="neutral" />
                      ))}
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant={isCurrent ? 'outline' : 'primary'}
                    trailingIcon={ArrowRight}
                    isLoading={isSelecting}
                    disabled={isInactive || Boolean(selectingCompanyId)}
                    disabledReason={
                      isInactive ? 'Membership or company is not active' : undefined
                    }
                    onClick={() => void handleSelectCompany(membership.companyId)}
                  >
                    Enter
                  </Button>
                </div>
              );
            })}
            {user?.companyOwner && (
              <div className="mt-1 flex flex-col gap-2">
                {ownedCompanies.length > 0 && (
                  <Button
                    variant="outline"
                    leadingIcon={ShieldCheck}
                    onClick={() => setAssignAdminCompanyId(ownedCompanies[0].companyId)}
                  >
                    Create &amp; Assign Company Administrator
                  </Button>
                )}
                <Link
                  to="/companies/new"
                  className="inline-flex min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)] items-center justify-center gap-1.5 rounded-md border border-line-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-hover"
                >
                  <Icon icon={Plus} size="xs" />
                  <span>Create Another Company</span>
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      <CreateCompanyAdministratorModal
        open={Boolean(assignAdminCompanyId)}
        onClose={() => setAssignAdminCompanyId(null)}
        defaultCompanyId={assignAdminCompanyId}
      />
    </AuthLayout>
  );
}

export function NoCompanyMembershipView() {
  const { user, logout } = useEmployeeAuth();
  return (
    <div className="mx-auto max-w-[680px] py-10 px-4">
      <EmptyState
        icon={Building2}
        tone="warning"
        headingAs="h1"
        title="No Active Company Membership"
        description={
          user
            ? `Your account (${user.email}) is authenticated but has zero active company memberships. Accept an invitation or contact your administrator.`
            : 'Your account has zero active company memberships.'
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" leadingIcon={LogOut} onClick={() => void logout()}>
              Sign Out
            </Button>
            <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
              <Icon icon={Building2} size="xs" />
              Company access requires an active membership
            </span>
          </div>
        }
      />
    </div>
  );
}

