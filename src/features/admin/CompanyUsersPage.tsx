import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MailPlus,
  Power,
  PowerOff,
  RefreshCw,
  ShieldCheck,
  UserCog,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  DataTable,
  Pagination,
  RowActions,
  type DataTableColumn,
} from '../../components/data-display';
import { Alert, useToast } from '../../components/feedback';
import { Card } from '../../components/layout';
import { Tabs } from '../../components/navigation/Tabs';
import { Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import { FormField } from '../../components/ui/FormField';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { Switch } from '../../components/ui/Switch';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS, SYSTEM_ROLES } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { userManagementService } from '../../services/userManagementService';
import type { CompanyUserView, EmployeeInvitationView, RoleView } from '../../types/auth';
import { formatDateTime } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';
import { useEmployeeAuth } from '../authentication/EmployeeAuthContext';
import { CreateCompanyAdministratorModal } from './CreateCompanyAdministratorModal';

export function CompanyUsersPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const { user, memberships, activeCompany } = useEmployeeAuth();
  const { companyId, hasPermission, hasAnyPermission } = useActiveScope();

  const canViewUsers = hasPermission(PERMISSIONS.USER_VIEW);
  const canManageUsers = hasPermission(PERMISSIONS.USER_MANAGE);
  const canInviteUsers = hasPermission(PERMISSIONS.USER_INVITE);
  const canViewRoles = hasPermission(PERMISSIONS.ROLE_VIEW);
  const canManageRoles = hasPermission(PERMISSIONS.ROLE_MANAGE);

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
  const canCreateCompanyAdmin = Boolean(user?.companyOwner) && ownedCompanies.length > 0;
  const isActiveCompanyOwner = Boolean(activeCompany?.roles.includes(SYSTEM_ROLES.COMPANY_OWNER));

  const [tab, setTab] = useState(canViewUsers ? 'users' : 'invitations');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [createAdminOpen, setCreateAdminOpen] = useState(false);
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editRolesTarget, setEditRolesTarget] = useState<CompanyUserView | null>(null);

  // Add User modal state
  const [newUserFullName, setNewUserFullName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserSendActivation, setNewUserSendActivation] = useState(false);
  const [newUserRoleIds, setNewUserRoleIds] = useState<string[]>([]);
  const [addUserError, setAddUserError] = useState<string | null>(null);

  // Invite modal state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteFullName, setInviteFullName] = useState('');
  const [inviteRoleIds, setInviteRoleIds] = useState<string[]>([]);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Role editor state
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [roleEditError, setRoleEditError] = useState<string | null>(null);

  const usersQuery = useQuery({
    queryKey: ['company-users', 'list', companyId, page, size],
    queryFn: () => userManagementService.listUsers({ page, size }),
    enabled: Boolean(companyId) && canViewUsers,
  });

  const invitationsQuery = useQuery({
    queryKey: ['company-users', 'invitations', companyId],
    queryFn: () => userManagementService.listInvitations(),
    enabled: Boolean(companyId) && hasAnyPermission([PERMISSIONS.USER_INVITE, PERMISSIONS.USER_VIEW]),
  });

  const rolesQuery = useQuery({
    queryKey: ['company-users', 'roles', companyId],
    queryFn: () => userManagementService.listRoles(),
    enabled: Boolean(companyId) && canViewRoles,
  });

  const assignableRoles = useMemo(() => {
    const roles = rolesQuery.data ?? [];
    if (isActiveCompanyOwner) {
      return roles;
    }
    return roles.filter((r) => r.roleCode !== SYSTEM_ROLES.COMPANY_OWNER);
  }, [isActiveCompanyOwner, rolesQuery.data]);

  const roleById = useMemo(() => {
    const map = new Map<string, RoleView>();
    for (const role of rolesQuery.data ?? []) {
      map.set(role.id, role);
    }
    return map;
  }, [rolesQuery.data]);

  const roleIdByCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const role of rolesQuery.data ?? []) {
      map.set(role.roleCode, role.id);
    }
    return map;
  }, [rolesQuery.data]);

  const toggleMembershipMutation = useMutation({
    mutationFn: ({ membershipId, activate }: { membershipId: string; activate: boolean }) =>
      activate
        ? userManagementService.activateMembership(membershipId)
        : userManagementService.deactivateMembership(membershipId),
    onSuccess: (updated) => {
      pushToast({
        tone: 'success',
        title: 'Membership updated',
        message: `Membership is now ${updated.status}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['company-users', 'list', companyId] });
    },
    onError: (err) => {
      pushToast({
        tone: 'error',
        title: 'Could not update membership',
        message: normalizeApiError(err).message,
      });
    },
  });

  const createUserMutation = useMutation({
    mutationFn: userManagementService.createUser,
    onSuccess: (created) => {
      pushToast({
        tone: 'success',
        title: 'Company user created',
        message: created.email ?? created.fullName ?? 'User added to company.',
      });
      setAddUserOpen(false);
      setNewUserFullName('');
      setNewUserEmail('');
      setNewUserPhone('');
      setNewUserPassword('');
      setNewUserSendActivation(false);
      setNewUserRoleIds([]);
      setAddUserError(null);
      void queryClient.invalidateQueries({ queryKey: ['company-users', 'list', companyId] });
    },
    onError: (err) => setAddUserError(normalizeApiError(err).message),
  });

  const inviteMutation = useMutation({
    mutationFn: userManagementService.inviteEmployee,
    onSuccess: (created) => {
      pushToast({
        tone: 'success',
        title: 'Invitation sent',
        message: `Invited ${created.invitedEmail}.`,
      });
      setInviteOpen(false);
      setInviteEmail('');
      setInviteFullName('');
      setInviteRoleIds([]);
      setInviteError(null);
      void queryClient.invalidateQueries({ queryKey: ['company-users', 'invitations', companyId] });
    },
    onError: (err) => setInviteError(normalizeApiError(err).message),
  });

  const revokeInviteMutation = useMutation({
    mutationFn: (invitationId: string) => userManagementService.revokeInvitation(invitationId),
    onSuccess: () => {
      pushToast({ tone: 'warning', title: 'Invitation revoked' });
      void queryClient.invalidateQueries({ queryKey: ['company-users', 'invitations', companyId] });
    },
    onError: (err) => {
      pushToast({
        tone: 'error',
        title: 'Could not revoke invitation',
        message: normalizeApiError(err).message,
      });
    },
  });

  const replaceRolesMutation = useMutation({
    mutationFn: ({ membershipId, roleIds }: { membershipId: string; roleIds: string[] }) =>
      userManagementService.replaceMembershipRoles(membershipId, roleIds),
    onSuccess: () => {
      pushToast({ tone: 'success', title: 'Membership roles updated' });
      setEditRolesTarget(null);
      setRoleEditError(null);
      void queryClient.invalidateQueries({ queryKey: ['company-users', 'list', companyId] });
    },
    onError: (err) => setRoleEditError(normalizeApiError(err).message),
  });

  const openRoleEditor = (target: CompanyUserView) => {
    const initialIds = target.roles
      .map((code) => roleIdByCode.get(code))
      .filter((id): id is string => Boolean(id));
    setSelectedRoleIds(initialIds);
    setRoleEditError(null);
    setEditRolesTarget(target);
  };

  const toggleIdInList = (list: string[], id: string): string[] =>
    list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

  const handleAddUserSubmit = (event: FormEvent) => {
    event.preventDefault();
    setAddUserError(null);
    if (!newUserFullName.trim() || !newUserEmail.trim()) {
      setAddUserError('Full name and email are required.');
      return;
    }
    if (newUserRoleIds.length === 0) {
      setAddUserError('Select at least one role.');
      return;
    }
    if (!newUserSendActivation && newUserPassword.trim().length < 4) {
      setAddUserError('Initial password must be at least 4 characters (or enable activation email).');
      return;
    }
    createUserMutation.mutate({
      fullName: newUserFullName.trim(),
      email: newUserEmail.trim(),
      phoneNumber: newUserPhone.trim() || undefined,
      initialPassword: newUserSendActivation ? undefined : newUserPassword,
      sendActivationToken: newUserSendActivation,
      roleIds: newUserRoleIds,
    });
  };

  const handleInviteSubmit = (event: FormEvent) => {
    event.preventDefault();
    setInviteError(null);
    if (!inviteEmail.trim()) {
      setInviteError('Invited email is required.');
      return;
    }
    if (inviteRoleIds.length === 0) {
      setInviteError('Select at least one role.');
      return;
    }
    inviteMutation.mutate({
      email: inviteEmail.trim(),
      fullName: inviteFullName.trim() || undefined,
      roleIds: inviteRoleIds,
    });
  };

  const handleReplaceRolesSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!editRolesTarget) return;
    if (selectedRoleIds.length === 0) {
      setRoleEditError('At least one role must be assigned.');
      return;
    }
    replaceRolesMutation.mutate({
      membershipId: editRolesTarget.membershipId,
      roleIds: selectedRoleIds,
    });
  };

  const userColumns: DataTableColumn<CompanyUserView>[] = [
    {
      id: 'user',
      header: 'User',
      accessor: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.fullName ?? 'Unnamed User'}</p>
          <p className="truncate text-xs text-ink-muted">{row.email ?? '—'}</p>
        </div>
      ),
    },
    {
      id: 'roles',
      header: 'Roles',
      accessor: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.roles.map((role) => (
            <StatusBadge
              key={role}
              size="sm"
              label={role}
              tone={
                role === SYSTEM_ROLES.COMPANY_OWNER || role === SYSTEM_ROLES.COMPANY_ADMINISTRATOR
                  ? 'info'
                  : 'neutral'
              }
            />
          ))}
        </div>
      ),
    },
    {
      id: 'accountStatus',
      header: 'Account',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.accountStatus);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
    {
      id: 'membershipStatus',
      header: 'Membership',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.membershipStatus);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
    {
      id: 'lastLogin',
      header: 'Last Login',
      accessor: (row) => (
        <span className="text-xs text-ink-secondary">
          {row.lastLoginAt ? formatDateTime(row.lastLoginAt) : 'Never'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      accessor: (row) => {
        const isSelf = row.userId === user?.id;
        const menuItems = [];
        if (canManageRoles && canViewRoles && (!isSelf || isActiveCompanyOwner)) {
          menuItems.push({
            id: 'edit-roles',
            label: 'Assign Roles',
            icon: UserCog,
            onSelect: () => openRoleEditor(row),
          });
        }
        if (canManageUsers && !isSelf) {
          menuItems.push(
            row.membershipStatus === 'ACTIVE'
              ? {
                  id: 'deactivate',
                  label: 'Deactivate Membership',
                  icon: PowerOff,
                  tone: 'danger' as const,
                  onSelect: () =>
                    toggleMembershipMutation.mutate({
                      membershipId: row.membershipId,
                      activate: false,
                    }),
                }
              : {
                  id: 'activate',
                  label: 'Activate Membership',
                  icon: Power,
                  onSelect: () =>
                    toggleMembershipMutation.mutate({
                      membershipId: row.membershipId,
                      activate: true,
                    }),
                }
          );
        }
        if (menuItems.length === 0) {
          return <span className="text-xs text-ink-muted">—</span>;
        }
        return (
          <RowActions
            primaryAction={
              canManageRoles && canViewRoles && (!isSelf || isActiveCompanyOwner)
                ? {
                    label: 'Roles',
                    onClick: () => openRoleEditor(row),
                  }
                : undefined
            }
            menuItems={menuItems}
          />
        );
      },
    },
  ];

  const invitationColumns: DataTableColumn<EmployeeInvitationView>[] = [
    {
      id: 'invited',
      header: 'Invitee',
      accessor: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{row.invitedFullName || row.invitedEmail}</p>
          <p className="truncate text-xs text-ink-muted">{row.invitedEmail}</p>
        </div>
      ),
    },
    {
      id: 'roles',
      header: 'Intended Roles',
      accessor: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.roleIds.map((rid) => (
            <StatusBadge
              key={rid}
              size="sm"
              label={roleById.get(rid)?.roleCode ?? rid.slice(0, 8)}
              tone="neutral"
            />
          ))}
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      accessor: (row) => {
        const meta = getStatusBadgeMeta(row.status);
        return <StatusBadge label={meta.label} tone={meta.tone} size="sm" />;
      },
    },
    {
      id: 'expiresAt',
      header: 'Expires',
      accessor: (row) => (
        <span className="text-xs text-ink-secondary">{formatDateTime(row.expiresAt)}</span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      accessor: (row) =>
        canInviteUsers && row.status === 'PENDING' ? (
          <Button
            size="sm"
            variant="outline"
            leadingIcon={XCircle}
            isLoading={revokeInviteMutation.isPending}
            onClick={() => revokeInviteMutation.mutate(row.id)}
          >
            Revoke
          </Button>
        ) : (
          <span className="text-xs text-ink-muted">—</span>
        ),
    },
  ];

  const users = usersQuery.data?.items ?? [];
  const invitations = invitationsQuery.data ?? [];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Users & Administrators"
        subtitle={
          activeCompany
            ? `Manage Company Administrators, staff accounts, roles, and invitations for ${activeCompany.companyName}.`
            : 'Manage company users, roles, and invitations.'
        }
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Users & Administrators' }]}
        className="mb-0"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              leadingIcon={RefreshCw}
              onClick={() => void queryClient.invalidateQueries({ queryKey: ['company-users'] })}
            >
              Refresh
            </Button>
            {canInviteUsers && (
              <Button
                size="sm"
                variant="outline"
                leadingIcon={MailPlus}
                onClick={() => {
                  setInviteError(null);
                  setInviteOpen(true);
                }}
              >
                Invite Employee
              </Button>
            )}
            {canManageUsers && (
              <Button
                size="sm"
                variant="outline"
                leadingIcon={UserPlus}
                onClick={() => {
                  setAddUserError(null);
                  setAddUserOpen(true);
                }}
              >
                Add User
              </Button>
            )}
            {canCreateCompanyAdmin && (
              <Button
                size="sm"
                leadingIcon={ShieldCheck}
                onClick={() => setCreateAdminOpen(true)}
              >
                Create Company Administrator
              </Button>
            )}
          </div>
        }
      />

      {usersQuery.isError && (
        <Alert
          tone="error"
          title="Could not load company users"
          description={normalizeApiError(usersQuery.error).message}
        />
      )}

      {invitationsQuery.isError && (
        <Alert
          tone="error"
          title="Could not load invitations"
          description={normalizeApiError(invitationsQuery.error).message}
        />
      )}

      <Card>
        <Tabs
          activeId={tab}
          onChange={setTab}
          items={[
            ...(canViewUsers
              ? [
                  {
                    id: 'users',
                    label: `Company Users (${usersQuery.data?.totalElements ?? users.length})`,
                    content: (
                      <div className="flex flex-col gap-3">
                        <DataTable
                          data={users}
                          columns={userColumns}
                          getRowKey={(row) => row.membershipId}
                          isLoading={usersQuery.isLoading}
                          emptyState={{
                            icon: Users,
                            title: 'No company users yet',
                            description:
                              'Create a Company Administrator or invite employees to collaborate in this company.',
                          }}
                        />
                        {usersQuery.data && usersQuery.data.totalElements > 0 && (
                          <Pagination
                            page={usersQuery.data.page}
                            size={usersQuery.data.size}
                            totalElements={usersQuery.data.totalElements}
                            totalPages={usersQuery.data.totalPages}
                            onPageChange={setPage}
                            onSizeChange={(nextSize) => {
                              setSize(nextSize);
                              setPage(0);
                            }}
                          />
                        )}
                      </div>
                    ),
                  },
                ]
              : []),
            {
              id: 'invitations',
              label: `Employee Invitations (${invitations.length})`,
              content: (
                <DataTable
                  data={invitations}
                  columns={invitationColumns}
                  getRowKey={(row) => row.id}
                  isLoading={invitationsQuery.isLoading}
                  emptyState={{
                    icon: MailPlus,
                    title: 'No employee invitations',
                    description: 'Sent employee invitations and their onboarding status appear here.',
                  }}
                />
              ),
            },
          ]}
        />
      </Card>

      <CreateCompanyAdministratorModal
        open={createAdminOpen}
        onClose={() => setCreateAdminOpen(false)}
        defaultCompanyId={companyId}
        onCreated={(_created, targetCompanyId) => {
          void queryClient.invalidateQueries({
            queryKey: ['company-users', 'list', targetCompanyId],
          });
        }}
      />

      {/* Add User Modal */}
      <Modal
        open={addUserOpen}
        onClose={() => setAddUserOpen(false)}
        isLoading={createUserMutation.isPending}
        title="Add Company User"
        description="Create an internal employee user inside the active company."
        footer={
          <>
            <Button
              variant="outline"
              disabled={createUserMutation.isPending}
              onClick={() => setAddUserOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="add-company-user-form"
              isLoading={createUserMutation.isPending}
            >
              Create User
            </Button>
          </>
        }
      >
        <form id="add-company-user-form" onSubmit={handleAddUserSubmit} noValidate className="flex flex-col gap-3.5">
          {addUserError && <Alert tone="error" title="Could not create user" description={addUserError} />}

          <FormField label="Full Name" required>
            <TextInput
              value={newUserFullName}
              disabled={createUserMutation.isPending}
              placeholder="Dawit Bekele"
              onChange={(e) => setNewUserFullName(e.target.value)}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField label="Email" required>
              <TextInput
                type="email"
                value={newUserEmail}
                disabled={createUserMutation.isPending}
                placeholder="user@company.et"
                onChange={(e) => setNewUserEmail(e.target.value)}
              />
            </FormField>
            <FormField label="Phone Number" optional>
              <TextInput
                type="tel"
                value={newUserPhone}
                disabled={createUserMutation.isPending}
                placeholder="+251911000000"
                onChange={(e) => setNewUserPhone(e.target.value)}
              />
            </FormField>
          </div>

          <Switch
            checked={newUserSendActivation}
            disabled={createUserMutation.isPending}
            onCheckedChange={setNewUserSendActivation}
            label="Send account activation token by email"
          />

          {!newUserSendActivation && (
            <FormField label="Initial Password" required helperText="Minimum 4 characters.">
              <PasswordInput
                value={newUserPassword}
                disabled={createUserMutation.isPending}
                placeholder="Enter initial password"
                onChange={(e) => setNewUserPassword(e.target.value)}
              />
            </FormField>
          )}

          <FormField label="Roles" required>
            <div className="flex flex-col gap-2 rounded-md border border-line-subtle p-3 max-h-48 overflow-y-auto">
              {assignableRoles.map((role) => (
                <Checkbox
                  key={role.id}
                  label={`${role.roleName} (${role.roleCode})`}
                  description={role.description ?? undefined}
                  checked={newUserRoleIds.includes(role.id)}
                  onChange={() => setNewUserRoleIds((prev) => toggleIdInList(prev, role.id))}
                />
              ))}
            </div>
          </FormField>
        </form>
      </Modal>

      {/* Invite Employee Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        isLoading={inviteMutation.isPending}
        title="Invite Employee"
        description="Send an onboarding invitation to join the active company."
        footer={
          <>
            <Button
              variant="outline"
              disabled={inviteMutation.isPending}
              onClick={() => setInviteOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" form="invite-employee-form" isLoading={inviteMutation.isPending}>
              Send Invitation
            </Button>
          </>
        }
      >
        <form id="invite-employee-form" onSubmit={handleInviteSubmit} noValidate className="flex flex-col gap-3.5">
          {inviteError && <Alert tone="error" title="Could not send invitation" description={inviteError} />}

          <FormField label="Email" required>
            <TextInput
              type="email"
              value={inviteEmail}
              disabled={inviteMutation.isPending}
              placeholder="invitee@company.et"
              onChange={(e) => setInviteEmail(e.target.value)}
            />
          </FormField>

          <FormField label="Full Name" optional>
            <TextInput
              value={inviteFullName}
              disabled={inviteMutation.isPending}
              placeholder="Optional display name"
              onChange={(e) => setInviteFullName(e.target.value)}
            />
          </FormField>

          <FormField label="Roles" required>
            <div className="flex flex-col gap-2 rounded-md border border-line-subtle p-3 max-h-48 overflow-y-auto">
              {assignableRoles.map((role) => (
                <Checkbox
                  key={role.id}
                  label={`${role.roleName} (${role.roleCode})`}
                  description={role.description ?? undefined}
                  checked={inviteRoleIds.includes(role.id)}
                  onChange={() => setInviteRoleIds((prev) => toggleIdInList(prev, role.id))}
                />
              ))}
            </div>
          </FormField>
        </form>
      </Modal>

      {/* Edit Membership Roles Modal */}
      <Modal
        open={Boolean(editRolesTarget)}
        onClose={() => setEditRolesTarget(null)}
        isLoading={replaceRolesMutation.isPending}
        title="Assign Company Roles"
        description={
          editRolesTarget
            ? `Update role assignments for ${editRolesTarget.fullName ?? editRolesTarget.email ?? 'member'}.`
            : undefined
        }
        footer={
          <>
            <Button
              variant="outline"
              disabled={replaceRolesMutation.isPending}
              onClick={() => setEditRolesTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="assign-roles-form"
              isLoading={replaceRolesMutation.isPending}
            >
              Save Roles
            </Button>
          </>
        }
      >
        <form id="assign-roles-form" onSubmit={handleReplaceRolesSubmit} noValidate className="flex flex-col gap-3.5">
          {roleEditError && <Alert tone="error" title="Could not update roles" description={roleEditError} />}

          <div className="flex flex-col gap-2 rounded-md border border-line-subtle p-3 max-h-56 overflow-y-auto">
            {assignableRoles.map((role) => (
              <Checkbox
                key={role.id}
                label={`${role.roleName} (${role.roleCode})`}
                description={role.description ?? undefined}
                checked={selectedRoleIds.includes(role.id)}
                onChange={() => setSelectedRoleIds((prev) => toggleIdInList(prev, role.id))}
              />
            ))}
          </div>
        </form>
      </Modal>
    </div>
  );
}

