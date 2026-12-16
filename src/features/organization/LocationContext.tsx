import { useQuery } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { PERMISSIONS } from '../../config/permissions';
import { organizationService } from '../../services/organizationService';
import type {
  BranchView,
  OrganizationHierarchyBranchView,
  WarehouseView,
} from '../../types/auth';
import { useEmployeeAuth } from '../authentication/EmployeeAuthContext';

export interface LocationContextValue {
  hierarchy: OrganizationHierarchyBranchView[];
  branches: BranchView[];
  warehouses: WarehouseView[];
  visibleWarehouses: WarehouseView[];
  selectedBranchId: string | null;
  selectedWarehouseId: string | null;
  selectedBranch: BranchView | null;
  selectedWarehouse: WarehouseView | null;
  companyWideLocationAccess: boolean;
  locationAccessSupported: boolean;
  hasZeroAssignedLocations: boolean;
  isLoadingLocations: boolean;
  locationError: string | null;
  setSelectedBranchId: (branchId: string | null) => void;
  setSelectedWarehouseId: (warehouseId: string | null) => void;
  clearLocationSelection: () => void;
  retryLocations: () => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

export function LocationProvider({ children }: { children: ReactNode }) {
  const { status, user, activeCompany, hasAnyPermission } = useEmployeeAuth();
  const [selection, setSelection] = useState<{
    companyId: string | null;
    branchId: string | null;
    warehouseId: string | null;
  }>({ companyId: null, branchId: null, warehouseId: null });

  const activeCompanyId = activeCompany?.companyId ?? null;
  const selectedBranchId =
    selection.companyId === activeCompanyId ? selection.branchId : null;
  const selectedWarehouseId =
    selection.companyId === activeCompanyId ? selection.warehouseId : null;

  const isInternalCompanyMode =
    status === 'authenticated' &&
    user?.actorType !== 'SUPER_ADMIN' &&
    Boolean(activeCompanyId);

  const locationAccessSupported =
    isInternalCompanyMode &&
    hasAnyPermission([
      PERMISSIONS.BRANCH_VIEW,
      PERMISSIONS.WAREHOUSE_VIEW,
      PERMISSIONS.COMPANY_VIEW,
    ]);

  const hierarchyQuery = useQuery({
    queryKey: ['organization', 'hierarchy', activeCompanyId],
    queryFn: organizationService.getHierarchy,
    enabled: locationAccessSupported,
    retry: false,
  });

  const hierarchy = useMemo(() => {
    if (!locationAccessSupported || !activeCompanyId) return [];
    return (hierarchyQuery.data ?? [])
      .filter((node) => node.branch.companyId === activeCompanyId)
      .map((node) => ({
        branch: node.branch,
        warehouses: node.warehouses.filter(
          (warehouse) =>
            warehouse.companyId === activeCompanyId &&
            warehouse.branchId === node.branch.id
        ),
      }));
  }, [locationAccessSupported, activeCompanyId, hierarchyQuery.data]);

  const branches = useMemo(() => hierarchy.map((node) => node.branch), [hierarchy]);

  const warehouses = useMemo(
    () => hierarchy.flatMap((node) => node.warehouses),
    [hierarchy]
  );

  // Revalidate selections whenever authorized hierarchy changes
  const validBranchId = useMemo(() => {
    if (!selectedBranchId) return null;
    return branches.some((b) => b.id === selectedBranchId) ? selectedBranchId : null;
  }, [selectedBranchId, branches]);

  const validWarehouseId = useMemo(() => {
    if (!selectedWarehouseId) return null;
    const match = warehouses.find((w) => w.id === selectedWarehouseId);
    if (!match) return null;
    if (validBranchId && match.branchId !== validBranchId) return null;
    return match.id;
  }, [selectedWarehouseId, warehouses, validBranchId]);

  const visibleWarehouses = useMemo(() => {
    if (!validBranchId) return warehouses;
    return warehouses.filter((w) => w.branchId === validBranchId);
  }, [warehouses, validBranchId]);

  const selectedBranch = useMemo(
    () => branches.find((b) => b.id === validBranchId) ?? null,
    [branches, validBranchId]
  );

  const selectedWarehouse = useMemo(
    () => warehouses.find((w) => w.id === validWarehouseId) ?? null,
    [warehouses, validWarehouseId]
  );

  const setSelectedBranchId = useCallback(
    (branchId: string | null) => {
      if (!activeCompanyId || !locationAccessSupported) {
        return;
      }
      if (branchId === null) {
        setSelection((prev) => ({
          companyId: activeCompanyId,
          branchId: null,
          warehouseId: prev.companyId === activeCompanyId ? prev.warehouseId : null,
        }));
        return;
      }
      if (!branches.some((b) => b.id === branchId)) {
        return;
      }
      setSelection((prev) => {
        const currentWarehouseId =
          prev.companyId === activeCompanyId ? prev.warehouseId : null;
        const currentWarehouse = currentWarehouseId
          ? warehouses.find((w) => w.id === currentWarehouseId)
          : null;
        return {
          companyId: activeCompanyId,
          branchId,
          warehouseId:
            currentWarehouse && currentWarehouse.branchId === branchId
              ? currentWarehouseId
              : null,
        };
      });
    },
    [activeCompanyId, locationAccessSupported, branches, warehouses]
  );

  const setSelectedWarehouseId = useCallback(
    (warehouseId: string | null) => {
      if (!activeCompanyId || !locationAccessSupported) {
        return;
      }
      if (warehouseId === null) {
        setSelection((prev) => ({
          companyId: activeCompanyId,
          branchId: prev.companyId === activeCompanyId ? prev.branchId : null,
          warehouseId: null,
        }));
        return;
      }
      const match = warehouses.find((w) => w.id === warehouseId);
      if (!match) {
        return;
      }
      setSelection({
        companyId: activeCompanyId,
        branchId: match.branchId,
        warehouseId: match.id,
      });
    },
    [activeCompanyId, locationAccessSupported, warehouses]
  );

  const clearLocationSelection = useCallback(() => {
    setSelection({
      companyId: activeCompanyId,
      branchId: null,
      warehouseId: null,
    });
  }, [activeCompanyId]);

  const companyWideLocationAccess = activeCompany?.companyWideLocationAccess ?? false;
  const hasZeroAssignedLocations =
    locationAccessSupported &&
    !companyWideLocationAccess &&
    !hierarchyQuery.isLoading &&
    !hierarchyQuery.isError &&
    warehouses.length === 0 &&
    (activeCompany?.allowedWarehouseIds.length ?? 0) === 0;

  const value = useMemo<LocationContextValue>(
    () => ({
      hierarchy,
      branches,
      warehouses,
      visibleWarehouses,
      selectedBranchId: validBranchId,
      selectedWarehouseId: validWarehouseId,
      selectedBranch,
      selectedWarehouse,
      companyWideLocationAccess,
      locationAccessSupported,
      hasZeroAssignedLocations,
      isLoadingLocations: locationAccessSupported && hierarchyQuery.isLoading,
      locationError:
        locationAccessSupported && hierarchyQuery.isError
          ? hierarchyQuery.error instanceof Error
            ? hierarchyQuery.error.message
            : 'Failed to load authorized locations'
          : null,
      setSelectedBranchId,
      setSelectedWarehouseId,
      clearLocationSelection,
      retryLocations: () => {
        void hierarchyQuery.refetch();
      },
    }),
    [
      hierarchy,
      branches,
      warehouses,
      visibleWarehouses,
      validBranchId,
      validWarehouseId,
      selectedBranch,
      selectedWarehouse,
      companyWideLocationAccess,
      locationAccessSupported,
      hasZeroAssignedLocations,
      hierarchyQuery,
      setSelectedBranchId,
      setSelectedWarehouseId,
      clearLocationSelection,
    ]
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLocationScope(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocationScope must be used within LocationProvider');
  }
  return ctx;
}

