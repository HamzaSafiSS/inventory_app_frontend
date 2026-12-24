import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  MapPin,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Warehouse,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  DataTable,
  FilterBar,
  KpiCard,
  RowActions,
  type DataTableColumn,
} from '../../components/data-display';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { Alert, useToast } from '../../components/feedback';
import { Tabs, type TabItem } from '../../components/navigation/Tabs';
import { Modal } from '../../components/overlay';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { TextInput } from '../../components/ui/TextInput';
import { PERMISSIONS } from '../../config/permissions';
import { useActiveScope } from '../../hooks/useActiveScope';
import { normalizeApiError } from '../../services/apiClient';
import { organizationService } from '../../services/organizationService';
import type { BranchView, WarehouseView } from '../../types/auth';
import { formatDateTime } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

function mapFieldErrors(error: unknown): Record<string, string> {
  const normalized = normalizeApiError(error);
  const next: Record<string, string> = {};
  for (const item of normalized.fieldErrors) {
    if (item.field && !next[item.field]) {
      next[item.field] = item.message;
    }
  }
  return next;
}

export function OrganizationPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const {
    companyId,
    hierarchy,
    hasPermission,
    hasZeroAssignedLocations,
    companyWideLocationAccess,
  } = useActiveScope();

  const canViewBranches = hasPermission(PERMISSIONS.BRANCH_VIEW);
  const canManageBranches = hasPermission(PERMISSIONS.BRANCH_MANAGE);
  const canViewWarehouses = hasPermission(PERMISSIONS.WAREHOUSE_VIEW);
  const canManageWarehouses = hasPermission(PERMISSIONS.WAREHOUSE_MANAGE);

  const [activeTab, setActiveTab] = useState<'branches' | 'warehouses'>(
    canViewBranches ? 'branches' : 'warehouses'
  );

  // Filters
  const [branchSearch, setBranchSearch] = useState('');
  const [branchStatusFilter, setBranchStatusFilter] = useState<StatusFilter>('ALL');
  const [warehouseSearch, setWarehouseSearch] = useState('');
  const [warehouseBranchFilter, setWarehouseBranchFilter] = useState('');
  const [warehouseStatusFilter, setWarehouseStatusFilter] = useState<StatusFilter>('ALL');

  // Branch modal state
  const [createBranchOpen, setCreateBranchOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BranchView | null>(null);
  const [branchCode, setBranchCode] = useState('');
  const [branchName, setBranchName] = useState('');
  const [branchPhone, setBranchPhone] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchFormError, setBranchFormError] = useState<string | null>(null);
  const [branchFieldErrors, setBranchFieldErrors] = useState<Record<string, string>>({});

  // Warehouse modal state
  const [createWarehouseOpen, setCreateWarehouseOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<WarehouseView | null>(null);
  const [warehouseBranchId, setWarehouseBranchId] = useState('');
  const [warehouseCode, setWarehouseCode] = useState('');
  const [warehouseName, setWarehouseName] = useState('');
  const [warehouseAddress, setWarehouseAddress] = useState('');
  const [warehouseFormError, setWarehouseFormError] = useState<string | null>(null);
  const [warehouseFieldErrors, setWarehouseFieldErrors] = useState<Record<string, string>>({});

  const branchesQuery = useQuery({
    queryKey: ['organization', 'branches', companyId],
    queryFn: organizationService.listBranches,
    enabled: Boolean(companyId) && canViewBranches,
  });

  const warehousesQuery = useQuery({
    queryKey: ['organization', 'warehouses', companyId],
    queryFn: () => organizationService.listWarehouses(),
    enabled: Boolean(companyId) && canViewWarehouses,
  });

  const invalidateOrganizationQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ['organization', 'branches', companyId] });
    void queryClient.invalidateQueries({ queryKey: ['organization', 'warehouses', companyId] });
    void queryClient.invalidateQueries({ queryKey: ['organization', 'hierarchy', companyId] });
  };

  const branches = useMemo(() => {
    if (canViewBranches) {
      return branchesQuery.data ?? [];
    }
    return hierarchy.map((node) => node.branch);
  }, [canViewBranches, branchesQuery.data, hierarchy]);

  const warehouses = useMemo(
    () => (canViewWarehouses ? (warehousesQuery.data ?? []) : []),
    [canViewWarehouses, warehousesQuery.data]
  );

  const branchMap = useMemo(() => {
    const map = new Map<string, BranchView>();
    for (const branch of branches) {
      map.set(branch.id, branch);
    }
    return map;
  }, [branches]);

  const activeBranches = useMemo(
    () => branches.filter((branch) => branch.status === 'ACTIVE'),
    [branches]
  );

  const warehouseCountsByBranch = useMemo(() => {
    const counts = new Map<string, { total: number; active: number }>();
    for (const warehouse of warehouses) {
      const entry = counts.get(warehouse.branchId) ?? { total: 0, active: 0 };
      entry.total += 1;
      if (warehouse.status === 'ACTIVE') {
        entry.active += 1;
      }
      counts.set(warehouse.branchId, entry);
    }
    return counts;
  }, [warehouses]);

  const filteredBranches = useMemo(() => {
    const term = branchSearch.trim().toLowerCase();
    return branches.filter((branch) => {
      if (branchStatusFilter !== 'ALL' && branch.status !== branchStatusFilter) {
        return false;
      }
      if (!term) return true;
      return (
        branch.branchCode.toLowerCase().includes(term) ||
        branch.branchName.toLowerCase().includes(term) ||
        (branch.address ?? '').toLowerCase().includes(term)
      );
    });
  }, [branches, branchSearch, branchStatusFilter]);

  const filteredWarehouses = useMemo(() => {
    const term = warehouseSearch.trim().toLowerCase();
    return warehouses.filter((warehouse) => {
      if (warehouseBranchFilter && warehouse.branchId !== warehouseBranchFilter) {
        return false;
      }
      if (warehouseStatusFilter !== 'ALL' && warehouse.status !== warehouseStatusFilter) {
        return false;
      }
      if (!term) return true;
      const parentBranch = branchMap.get(warehouse.branchId);
      return (
        warehouse.warehouseCode.toLowerCase().includes(term) ||
        warehouse.warehouseName.toLowerCase().includes(term) ||
        (warehouse.address ?? '').toLowerCase().includes(term) ||
        (parentBranch?.branchName ?? '').toLowerCase().includes(term)
      );
    });
  }, [warehouses, warehouseSearch, warehouseBranchFilter, warehouseStatusFilter, branchMap]);

  const resetBranchForm = () => {
    setBranchCode('');
    setBranchName('');
    setBranchPhone('');
    setBranchAddress('');
    setBranchFormError(null);
    setBranchFieldErrors({});
  };

  const resetWarehouseForm = () => {
    setWarehouseBranchId('');
    setWarehouseCode('');
    setWarehouseName('');
    setWarehouseAddress('');
    setWarehouseFormError(null);
    setWarehouseFieldErrors({});
  };

  const openCreateBranchModal = () => {
    resetBranchForm();
    setCreateBranchOpen(true);
  };

  const openEditBranchModal = (branch: BranchView) => {
    setBranchFormError(null);
    setBranchFieldErrors({});
    setBranchCode(branch.branchCode);
    setBranchName(branch.branchName);
    setBranchPhone(branch.phoneNumber ?? '');
    setBranchAddress(branch.address ?? '');
    setEditingBranch(branch);
  };

  const openCreateWarehouseModal = (preselectedBranchId?: string) => {
    resetWarehouseForm();
    const defaultBranchId =
      preselectedBranchId ?? (activeBranches.length === 1 ? activeBranches[0].id : '');
    setWarehouseBranchId(defaultBranchId);
    setCreateWarehouseOpen(true);
  };

  const openEditWarehouseModal = (warehouse: WarehouseView) => {
    setWarehouseFormError(null);
    setWarehouseFieldErrors({});
    setWarehouseBranchId(warehouse.branchId);
    setWarehouseCode(warehouse.warehouseCode);
    setWarehouseName(warehouse.warehouseName);
    setWarehouseAddress(warehouse.address ?? '');
    setEditingWarehouse(warehouse);
  };

  const createBranchMutation = useMutation({
    mutationFn: organizationService.createBranch,
    onSuccess: (created) => {
      pushToast({
        tone: 'success',
        title: 'Branch created',
        message: `${created.branchName} (${created.branchCode}) is now active.`,
      });
      setCreateBranchOpen(false);
      resetBranchForm();
      setActiveTab('branches');
      invalidateOrganizationQueries();
    },
    onError: (err) => {
      setBranchFormError(normalizeApiError(err).message);
      setBranchFieldErrors(mapFieldErrors(err));
    },
  });

  const updateBranchMutation = useMutation({
    mutationFn: ({
      branchId,
      command,
    }: {
      branchId: string;
      command: { branchName: string; phoneNumber?: string; address?: string };
    }) => organizationService.updateBranch(branchId, command),
    onSuccess: (updated) => {
      pushToast({
        tone: 'success',
        title: 'Branch updated',
        message: `${updated.branchName} (${updated.branchCode}) saved.`,
      });
      setEditingBranch(null);
      resetBranchForm();
      invalidateOrganizationQueries();
    },
    onError: (err) => {
      setBranchFormError(normalizeApiError(err).message);
      setBranchFieldErrors(mapFieldErrors(err));
    },
  });

  const toggleBranchStatusMutation = useMutation({
    mutationFn: ({ branchId, active }: { branchId: string; active: boolean }) =>
      active
        ? organizationService.activateBranch(branchId)
        : organizationService.deactivateBranch(branchId),
    onSuccess: (updated) => {
      pushToast({
        tone: 'success',
        title: 'Branch status updated',
        message: `${updated.branchName} is now ${updated.status}.`,
      });
      invalidateOrganizationQueries();
    },
    onError: (err) => {
      pushToast({
        tone: 'error',
        title: 'Could not update branch status',
        message: normalizeApiError(err).message,
      });
    },
  });

  const createWarehouseMutation = useMutation({
    mutationFn: organizationService.createWarehouse,
    onSuccess: (created) => {
      pushToast({
        tone: 'success',
        title: 'Warehouse created',
        message: `${created.warehouseName} (${created.warehouseCode}) is now active.`,
      });
      setCreateWarehouseOpen(false);
      resetWarehouseForm();
      setActiveTab('warehouses');
      invalidateOrganizationQueries();
    },
    onError: (err) => {
      setWarehouseFormError(normalizeApiError(err).message);
      setWarehouseFieldErrors(mapFieldErrors(err));
    },
  });

  const updateWarehouseMutation = useMutation({
    mutationFn: ({
      warehouseId,
      command,
    }: {
      warehouseId: string;
      command: { warehouseName: string; address?: string };
    }) => organizationService.updateWarehouse(warehouseId, command),
    onSuccess: (updated) => {
      pushToast({
        tone: 'success',
        title: 'Warehouse updated',
        message: `${updated.warehouseName} (${updated.warehouseCode}) saved.`,
      });
      setEditingWarehouse(null);
      resetWarehouseForm();
      invalidateOrganizationQueries();
    },
    onError: (err) => {
      setWarehouseFormError(normalizeApiError(err).message);
      setWarehouseFieldErrors(mapFieldErrors(err));
    },
  });

  const toggleWarehouseStatusMutation = useMutation({
    mutationFn: ({ warehouseId, active }: { warehouseId: string; active: boolean }) =>
      active
        ? organizationService.activateWarehouse(warehouseId)
        : organizationService.deactivateWarehouse(warehouseId),
    onSuccess: (updated) => {
      pushToast({
        tone: 'success',
        title: 'Warehouse status updated',
        message: `${updated.warehouseName} is now ${updated.status}.`,
      });
      invalidateOrganizationQueries();
    },
    onError: (err) => {
      pushToast({
        tone: 'error',
        title: 'Could not update warehouse status',
        message: normalizeApiError(err).message,
      });
    },
  });

  const handleCreateBranchSubmit = (event: FormEvent) => {
    event.preventDefault();
    setBranchFormError(null);

    const trimmedCode = branchCode.trim();
    const trimmedName = branchName.trim();
    const trimmedPhone = branchPhone.trim();
    const errors: Record<string, string> = {};

    if (!trimmedCode) {
      errors.branchCode = 'Branch code is required.';
    } else if (trimmedCode.length > 50) {
      errors.branchCode = 'Branch code must not exceed 50 characters.';
    }
    if (!trimmedName) {
      errors.branchName = 'Branch name is required.';
    } else if (trimmedName.length > 150) {
      errors.branchName = 'Branch name must not exceed 150 characters.';
    }
    if (trimmedPhone.length > 32) {
      errors.phoneNumber = 'Phone number must not exceed 32 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setBranchFieldErrors(errors);
      return;
    }

    setBranchFieldErrors({});
    createBranchMutation.mutate({
      branchCode: trimmedCode.toUpperCase(),
      branchName: trimmedName,
      phoneNumber: trimmedPhone || undefined,
      address: branchAddress.trim() || undefined,
    });
  };

  const handleEditBranchSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!editingBranch) return;
    setBranchFormError(null);

    const trimmedName = branchName.trim();
    const trimmedPhone = branchPhone.trim();
    const errors: Record<string, string> = {};

    if (!trimmedName) {
      errors.branchName = 'Branch name is required.';
    } else if (trimmedName.length > 150) {
      errors.branchName = 'Branch name must not exceed 150 characters.';
    }
    if (trimmedPhone.length > 32) {
      errors.phoneNumber = 'Phone number must not exceed 32 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setBranchFieldErrors(errors);
      return;
    }

    setBranchFieldErrors({});
    updateBranchMutation.mutate({
      branchId: editingBranch.id,
      command: {
        branchName: trimmedName,
        phoneNumber: trimmedPhone,
        address: branchAddress.trim(),
      },
    });
  };

  const handleCreateWarehouseSubmit = (event: FormEvent) => {
    event.preventDefault();
    setWarehouseFormError(null);

    const trimmedCode = warehouseCode.trim();
    const trimmedName = warehouseName.trim();
    const errors: Record<string, string> = {};

    if (!warehouseBranchId) {
      errors.branchId = 'Please select an active parent branch.';
    }
    if (!trimmedCode) {
      errors.warehouseCode = 'Warehouse code is required.';
    } else if (trimmedCode.length > 50) {
      errors.warehouseCode = 'Warehouse code must not exceed 50 characters.';
    }
    if (!trimmedName) {
      errors.warehouseName = 'Warehouse name is required.';
    } else if (trimmedName.length > 150) {
      errors.warehouseName = 'Warehouse name must not exceed 150 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setWarehouseFieldErrors(errors);
      return;
    }

    setWarehouseFieldErrors({});
    createWarehouseMutation.mutate({
      branchId: warehouseBranchId,
      warehouseCode: trimmedCode.toUpperCase(),
      warehouseName: trimmedName,
      address: warehouseAddress.trim() || undefined,
    });
  };

  const handleEditWarehouseSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!editingWarehouse) return;
    setWarehouseFormError(null);

    const trimmedName = warehouseName.trim();
    const errors: Record<string, string> = {};

    if (!trimmedName) {
      errors.warehouseName = 'Warehouse name is required.';
    } else if (trimmedName.length > 150) {
      errors.warehouseName = 'Warehouse name must not exceed 150 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setWarehouseFieldErrors(errors);
      return;
    }

    setWarehouseFieldErrors({});
    updateWarehouseMutation.mutate({
      warehouseId: editingWarehouse.id,
      command: {
        warehouseName: trimmedName,
        address: warehouseAddress.trim(),
      },
    });
  };

  const branchColumns: DataTableColumn<BranchView>[] = [
    {
      id: 'code',
      header: 'Code',
      accessor: (row) => <IdentifierChip value={row.branchCode} />,
    },
    {
      id: 'name',
      header: 'Branch Name',
      accessor: (row) => <span className="font-semibold text-ink">{row.branchName}</span>,
    },
    {
      id: 'phone',
      header: 'Phone',
      accessor: (row) => row.phoneNumber ?? '—',
    },
    {
      id: 'address',
      header: 'Address',
      accessor: (row) => row.address ?? '—',
    },
    {
      id: 'warehouses',
      header: 'Warehouses',
      numeric: true,
      align: 'right',
      accessor: (row) => {
        if (!canViewWarehouses) return '—';
        const count = warehouseCountsByBranch.get(row.id);
        return count ? `${count.active} / ${count.total} active` : '0';
      },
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
      id: 'created',
      header: 'Created',
      accessor: (row) => formatDateTime(row.createdAt),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      accessor: (row) => {
        if (!canManageBranches && !canManageWarehouses) {
          return '—';
        }
        const menuItems = canManageBranches
          ? [
              {
                id: 'edit',
                label: 'Edit Branch',
                icon: Pencil,
                onSelect: () => openEditBranchModal(row),
              },
              row.status === 'ACTIVE'
                ? {
                    id: 'deactivate',
                    label: 'Deactivate Branch',
                    icon: PowerOff,
                    tone: 'danger' as const,
                    onSelect: () =>
                      toggleBranchStatusMutation.mutate({ branchId: row.id, active: false }),
                  }
                : {
                    id: 'activate',
                    label: 'Activate Branch',
                    icon: Power,
                    onSelect: () =>
                      toggleBranchStatusMutation.mutate({ branchId: row.id, active: true }),
                  },
            ]
          : [];

        return (
          <RowActions
            rowLabel={row.branchName}
            primaryAction={
              canManageWarehouses
                ? {
                    label: 'Add Warehouse',
                    disabled: row.status !== 'ACTIVE',
                    onClick: () => openCreateWarehouseModal(row.id),
                  }
                : canManageBranches
                  ? {
                      label: 'Edit',
                      onClick: () => openEditBranchModal(row),
                    }
                  : undefined
            }
            menuItems={canManageWarehouses ? menuItems : menuItems.filter((i) => i.id !== 'edit')}
          />
        );
      },
    },
  ];

  const warehouseColumns: DataTableColumn<WarehouseView>[] = [
    {
      id: 'code',
      header: 'Code',
      accessor: (row) => <IdentifierChip value={row.warehouseCode} />,
    },
    {
      id: 'name',
      header: 'Warehouse Name',
      accessor: (row) => <span className="font-semibold text-ink">{row.warehouseName}</span>,
    },
    {
      id: 'branch',
      header: 'Parent Branch',
      accessor: (row) => {
        const parent = branchMap.get(row.branchId);
        return parent ? (
          <span>
            {parent.branchName}{' '}
            <span className="text-xs text-ink-muted">({parent.branchCode})</span>
          </span>
        ) : (
          <IdentifierChip value={row.branchId} />
        );
      },
    },
    {
      id: 'address',
      header: 'Address',
      accessor: (row) => row.address ?? '—',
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
      id: 'created',
      header: 'Created',
      accessor: (row) => formatDateTime(row.createdAt),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      accessor: (row) =>
        canManageWarehouses ? (
          <RowActions
            rowLabel={row.warehouseName}
            primaryAction={{
              label: 'Edit',
              onClick: () => openEditWarehouseModal(row),
            }}
            menuItems={[
              row.status === 'ACTIVE'
                ? {
                    id: 'deactivate',
                    label: 'Deactivate Warehouse',
                    icon: PowerOff,
                    tone: 'danger',
                    onSelect: () =>
                      toggleWarehouseStatusMutation.mutate({
                        warehouseId: row.id,
                        active: false,
                      }),
                  }
                : {
                    id: 'activate',
                    label: 'Activate Warehouse',
                    icon: Power,
                    onSelect: () =>
                      toggleWarehouseStatusMutation.mutate({
                        warehouseId: row.id,
                        active: true,
                      }),
                  },
            ]}
          />
        ) : (
          '—'
        ),
    },
  ];

  const tabItems: TabItem[] = [];
  if (canViewBranches) {
    tabItems.push({
      id: 'branches',
      label: 'Branches',
      count: branches.length,
      content: (
        <div className="flex flex-col gap-4">
          <FilterBar
            searchSlot={
              <SearchInput
                placeholder="Search branch code, name, or address..."
                value={branchSearch}
                onChange={(e) => setBranchSearch(e.target.value)}
                onClear={() => setBranchSearch('')}
              />
            }
            filtersSlot={
              <Select
                aria-label="Filter branches by status"
                value={branchStatusFilter}
                onChange={(e) => setBranchStatusFilter(e.target.value as StatusFilter)}
                options={[
                  { value: 'ALL', label: 'All statuses' },
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'INACTIVE', label: 'Inactive' },
                ]}
              />
            }
          />

          {branchesQuery.isError ? (
            <Alert
              tone="error"
              title="Could not load branches"
              description={normalizeApiError(branchesQuery.error).message}
            />
          ) : (
            <DataTable
              data={filteredBranches}
              columns={branchColumns}
              getRowKey={(row) => row.id}
              isLoading={branchesQuery.isLoading}
              emptyState={{
                icon: Building2,
                title: branches.length === 0 ? 'No branches yet' : 'No matching branches',
                description:
                  branches.length === 0
                    ? canManageBranches
                      ? 'Create your first branch before adding warehouses.'
                      : 'No branches are currently assigned to your membership.'
                    : 'Adjust your search query or status filter.',
                action:
                  branches.length === 0 && canManageBranches ? (
                    <Button leadingIcon={Plus} onClick={openCreateBranchModal}>
                      Create Branch
                    </Button>
                  ) : undefined,
              }}
            />
          )}
        </div>
      ),
    });
  }

  if (canViewWarehouses) {
    tabItems.push({
      id: 'warehouses',
      label: 'Warehouses',
      count: warehouses.length,
      content: (
        <div className="flex flex-col gap-4">
          <FilterBar
            searchSlot={
              <SearchInput
                placeholder="Search warehouse code, name, or branch..."
                value={warehouseSearch}
                onChange={(e) => setWarehouseSearch(e.target.value)}
                onClear={() => setWarehouseSearch('')}
              />
            }
            filtersSlot={
              <div className="flex flex-wrap items-center gap-2">
                {branches.length > 0 && (
                  <Select
                    aria-label="Filter warehouses by branch"
                    value={warehouseBranchFilter}
                    onChange={(e) => setWarehouseBranchFilter(e.target.value)}
                    options={[
                      { value: '', label: 'All branches' },
                      ...branches.map((b) => ({
                        value: b.id,
                        label: `${b.branchName} (${b.branchCode})`,
                      })),
                    ]}
                  />
                )}
                <Select
                  aria-label="Filter warehouses by status"
                  value={warehouseStatusFilter}
                  onChange={(e) => setWarehouseStatusFilter(e.target.value as StatusFilter)}
                  options={[
                    { value: 'ALL', label: 'All statuses' },
                    { value: 'ACTIVE', label: 'Active' },
                    { value: 'INACTIVE', label: 'Inactive' },
                  ]}
                />
              </div>
            }
          />

          {warehousesQuery.isError ? (
            <Alert
              tone="error"
              title="Could not load warehouses"
              description={normalizeApiError(warehousesQuery.error).message}
            />
          ) : (
            <DataTable
              data={filteredWarehouses}
              columns={warehouseColumns}
              getRowKey={(row) => row.id}
              isLoading={warehousesQuery.isLoading}
              emptyState={{
                icon: Warehouse,
                title: warehouses.length === 0 ? 'No warehouses yet' : 'No matching warehouses',
                description:
                  warehouses.length === 0
                    ? canManageWarehouses
                      ? activeBranches.length > 0
                        ? 'Create a warehouse under an active branch to start managing inventory.'
                        : 'Create an active branch first, then add warehouses under it.'
                      : 'No warehouses are currently assigned to your membership.'
                    : 'Adjust your search query or filters.',
                action:
                  warehouses.length === 0 && canManageWarehouses ? (
                    activeBranches.length > 0 ? (
                      <Button leadingIcon={Plus} onClick={() => openCreateWarehouseModal()}>
                        Create Warehouse
                      </Button>
                    ) : canManageBranches ? (
                      <Button leadingIcon={Plus} onClick={openCreateBranchModal}>
                        Create Branch First
                      </Button>
                    ) : undefined
                  ) : undefined,
              }}
            />
          )}
        </div>
      ),
    });
  }

  const effectiveTab =
    tabItems.find((item) => item.id === activeTab)?.id ?? tabItems[0]?.id ?? 'branches';

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Organization: Branches & Warehouses"
        subtitle="Create and manage company branches and storage warehouses within your active company"
        breadcrumbs={[{ label: 'Overview', to: '/' }, { label: 'Organization' }]}
        className="mb-0"
        actions={
          canManageBranches || canManageWarehouses ? (
            <div className="flex flex-wrap items-center gap-2">
              {canManageBranches && (
                <Button
                  variant={canManageWarehouses ? 'outline' : 'primary'}
                  leadingIcon={Plus}
                  onClick={openCreateBranchModal}
                >
                  Create Branch
                </Button>
              )}
              {canManageWarehouses && (
                <Button leadingIcon={Plus} onClick={() => openCreateWarehouseModal()}>
                  Create Warehouse
                </Button>
              )}
            </div>
          ) : undefined
        }
      />

      {!companyWideLocationAccess && hasZeroAssignedLocations && (
        <Alert
          tone="warning"
          title="No locations assigned"
          description="Your membership currently has zero branch or warehouse assignments. Contact a Company Owner or Company Administrator to assign locations."
        />
      )}

      {(canViewBranches || canViewWarehouses) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {canViewBranches && (
            <KpiCard
              label="Branches"
              value={branches.length}
              meta={`${activeBranches.length} active`}
              icon={Building2}
            />
          )}
          {canViewWarehouses && (
            <KpiCard
              label="Warehouses"
              value={warehouses.length}
              meta={`${warehouses.filter((w) => w.status === 'ACTIVE').length} active`}
              icon={Warehouse}
            />
          )}
          <KpiCard
            label="Location Access Scope"
            value={companyWideLocationAccess ? 'Company-Wide' : 'Assigned Scope'}
            meta={
              companyWideLocationAccess
                ? 'Unrestricted across all company locations'
                : `${branches.length} branches · ${warehouses.length} warehouses`
            }
            icon={MapPin}
          />
        </div>
      )}

      {tabItems.length > 0 ? (
        <Tabs
          items={tabItems}
          activeId={effectiveTab}
          onChange={(id) => setActiveTab(id as 'branches' | 'warehouses')}
          ariaLabel="Organization sections"
        />
      ) : (
        <Alert
          tone="info"
          title="Read-only organization overview"
          description="You do not have BRANCH_VIEW or WAREHOUSE_VIEW permissions to browse branch or warehouse lists."
        />
      )}

      {/* Create Branch Modal */}
      <Modal
        open={createBranchOpen}
        onClose={() => {
          setCreateBranchOpen(false);
          resetBranchForm();
        }}
        isLoading={createBranchMutation.isPending}
        title="Create Branch"
        description="Add a new branch to the active company. Branches start as ACTIVE."
        footer={
          <>
            <Button
              variant="outline"
              disabled={createBranchMutation.isPending}
              onClick={() => {
                setCreateBranchOpen(false);
                resetBranchForm();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-branch-form"
              isLoading={createBranchMutation.isPending}
              loadingText="Creating..."
            >
              Create Branch
            </Button>
          </>
        }
      >
        <form id="create-branch-form" onSubmit={handleCreateBranchSubmit} noValidate className="flex flex-col gap-3.5">
          {branchFormError && (
            <Alert tone="error" title="Could not create branch" description={branchFormError} />
          )}

          <FormField
            label="Branch Code"
            required
            error={branchFieldErrors.branchCode}
            helperText="Unique short code (automatically uppercased, e.g. MAIN)."
          >
            <TextInput
              variant="code"
              value={branchCode}
              maxLength={50}
              disabled={createBranchMutation.isPending}
              placeholder="MAIN"
              onChange={(e) => setBranchCode(e.target.value)}
            />
          </FormField>

          <FormField label="Branch Name" required error={branchFieldErrors.branchName}>
            <TextInput
              value={branchName}
              maxLength={150}
              disabled={createBranchMutation.isPending}
              placeholder="Main Addis Ababa Branch"
              onChange={(e) => setBranchName(e.target.value)}
            />
          </FormField>

          <FormField label="Phone Number" optional error={branchFieldErrors.phoneNumber}>
            <TextInput
              type="tel"
              value={branchPhone}
              maxLength={32}
              disabled={createBranchMutation.isPending}
              placeholder="+251115550000"
              onChange={(e) => setBranchPhone(e.target.value)}
            />
          </FormField>

          <FormField label="Address" optional error={branchFieldErrors.address}>
            <Textarea
              value={branchAddress}
              rows={2}
              disabled={createBranchMutation.isPending}
              placeholder="Bole Sub-City, Addis Ababa"
              onChange={(e) => setBranchAddress(e.target.value)}
            />
          </FormField>
        </form>
      </Modal>

      {/* Edit Branch Modal */}
      <Modal
        open={Boolean(editingBranch)}
        onClose={() => {
          setEditingBranch(null);
          resetBranchForm();
        }}
        isLoading={updateBranchMutation.isPending}
        title="Edit Branch"
        description="Update branch details for the active company."
        footer={
          <>
            <Button
              variant="outline"
              disabled={updateBranchMutation.isPending}
              onClick={() => {
                setEditingBranch(null);
                resetBranchForm();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-branch-form"
              isLoading={updateBranchMutation.isPending}
              loadingText="Saving..."
            >
              Save Changes
            </Button>
          </>
        }
      >
        <form id="edit-branch-form" onSubmit={handleEditBranchSubmit} noValidate className="flex flex-col gap-3.5">
          {branchFormError && (
            <Alert tone="error" title="Could not update branch" description={branchFormError} />
          )}

          <FormField label="Branch Code">
            <TextInput variant="code" value={branchCode} readOnly />
          </FormField>

          <FormField label="Branch Name" required error={branchFieldErrors.branchName}>
            <TextInput
              value={branchName}
              maxLength={150}
              disabled={updateBranchMutation.isPending}
              onChange={(e) => setBranchName(e.target.value)}
            />
          </FormField>

          <FormField label="Phone Number" optional error={branchFieldErrors.phoneNumber}>
            <TextInput
              type="tel"
              value={branchPhone}
              maxLength={32}
              disabled={updateBranchMutation.isPending}
              onChange={(e) => setBranchPhone(e.target.value)}
            />
          </FormField>

          <FormField label="Address" optional error={branchFieldErrors.address}>
            <Textarea
              value={branchAddress}
              rows={2}
              disabled={updateBranchMutation.isPending}
              onChange={(e) => setBranchAddress(e.target.value)}
            />
          </FormField>
        </form>
      </Modal>

      {/* Create Warehouse Modal */}
      <Modal
        open={createWarehouseOpen}
        onClose={() => {
          setCreateWarehouseOpen(false);
          resetWarehouseForm();
        }}
        isLoading={createWarehouseMutation.isPending}
        title="Create Warehouse"
        description="Add a new warehouse under an active branch. Warehouses start as ACTIVE."
        footer={
          <>
            <Button
              variant="outline"
              disabled={createWarehouseMutation.isPending}
              onClick={() => {
                setCreateWarehouseOpen(false);
                resetWarehouseForm();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-warehouse-form"
              disabled={activeBranches.length === 0}
              isLoading={createWarehouseMutation.isPending}
              loadingText="Creating..."
            >
              Create Warehouse
            </Button>
          </>
        }
      >
        <form
          id="create-warehouse-form"
          onSubmit={handleCreateWarehouseSubmit}
          noValidate
          className="flex flex-col gap-3.5"
        >
          {activeBranches.length === 0 && (
            <Alert
              tone="warning"
              title="Active branch required"
              description="A warehouse must belong to an active branch. Create or activate a branch first."
              action={
                canManageBranches ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setCreateWarehouseOpen(false);
                      resetWarehouseForm();
                      openCreateBranchModal();
                    }}
                  >
                    Create Branch
                  </Button>
                ) : undefined
              }
            />
          )}

          {warehouseFormError && (
            <Alert
              tone="error"
              title="Could not create warehouse"
              description={warehouseFormError}
            />
          )}

          <FormField label="Parent Branch" required error={warehouseFieldErrors.branchId}>
            <Select
              value={warehouseBranchId}
              disabled={createWarehouseMutation.isPending || activeBranches.length === 0}
              placeholder="Select an active branch..."
              onChange={(e) => setWarehouseBranchId(e.target.value)}
              options={activeBranches.map((branch) => ({
                value: branch.id,
                label: `${branch.branchName} (${branch.branchCode})`,
              }))}
            />
          </FormField>

          <FormField
            label="Warehouse Code"
            required
            error={warehouseFieldErrors.warehouseCode}
            helperText="Unique short code (automatically uppercased, e.g. WH-01)."
          >
            <TextInput
              variant="code"
              value={warehouseCode}
              maxLength={50}
              disabled={createWarehouseMutation.isPending}
              placeholder="WH-01"
              onChange={(e) => setWarehouseCode(e.target.value)}
            />
          </FormField>

          <FormField label="Warehouse Name" required error={warehouseFieldErrors.warehouseName}>
            <TextInput
              value={warehouseName}
              maxLength={150}
              disabled={createWarehouseMutation.isPending}
              placeholder="Central Warehouse"
              onChange={(e) => setWarehouseName(e.target.value)}
            />
          </FormField>

          <FormField label="Address" optional error={warehouseFieldErrors.address}>
            <Textarea
              value={warehouseAddress}
              rows={2}
              disabled={createWarehouseMutation.isPending}
              placeholder="Industrial Zone Block B, Addis Ababa"
              onChange={(e) => setWarehouseAddress(e.target.value)}
            />
          </FormField>
        </form>
      </Modal>

      {/* Edit Warehouse Modal */}
      <Modal
        open={Boolean(editingWarehouse)}
        onClose={() => {
          setEditingWarehouse(null);
          resetWarehouseForm();
        }}
        isLoading={updateWarehouseMutation.isPending}
        title="Edit Warehouse"
        description="Update warehouse details."
        footer={
          <>
            <Button
              variant="outline"
              disabled={updateWarehouseMutation.isPending}
              onClick={() => {
                setEditingWarehouse(null);
                resetWarehouseForm();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-warehouse-form"
              isLoading={updateWarehouseMutation.isPending}
              loadingText="Saving..."
            >
              Save Changes
            </Button>
          </>
        }
      >
        <form
          id="edit-warehouse-form"
          onSubmit={handleEditWarehouseSubmit}
          noValidate
          className="flex flex-col gap-3.5"
        >
          {warehouseFormError && (
            <Alert
              tone="error"
              title="Could not update warehouse"
              description={warehouseFormError}
            />
          )}

          <FormField label="Parent Branch">
            <TextInput
              value={
                branchMap.get(warehouseBranchId)
                  ? `${branchMap.get(warehouseBranchId)!.branchName} (${branchMap.get(warehouseBranchId)!.branchCode})`
                  : warehouseBranchId
              }
              readOnly
            />
          </FormField>

          <FormField label="Warehouse Code">
            <TextInput variant="code" value={warehouseCode} readOnly />
          </FormField>

          <FormField label="Warehouse Name" required error={warehouseFieldErrors.warehouseName}>
            <TextInput
              value={warehouseName}
              maxLength={150}
              disabled={updateWarehouseMutation.isPending}
              onChange={(e) => setWarehouseName(e.target.value)}
            />
          </FormField>

          <FormField label="Address" optional error={warehouseFieldErrors.address}>
            <Textarea
              value={warehouseAddress}
              rows={2}
              disabled={updateWarehouseMutation.isPending}
              onChange={(e) => setWarehouseAddress(e.target.value)}
            />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}

