import { useEmployeeAuth } from '../features/authentication/EmployeeAuthContext';
import { useLocationScope } from '../features/organization/LocationContext';

/**
 * Combines active company, permission checks, and selected/authorized branch+warehouse scope
 * so all business module queries key off companyId and respect zero-location boundaries.
 */
export function useActiveScope() {
  const {
    user,
    activeCompany,
    permissions,
    hasPermission,
    hasAnyPermission,
  } = useEmployeeAuth();
  const location = useLocationScope();

  const companyId = activeCompany?.companyId ?? null;
  const effectiveWarehouseId = location.selectedWarehouseId ?? undefined;
  const isZeroScopeRestricted =
    Boolean(companyId) &&
    !location.companyWideLocationAccess &&
    location.hasZeroAssignedLocations;

  return {
    user,
    companyId,
    activeCompany,
    permissions,
    hasPermission,
    hasAnyPermission,
    effectiveWarehouseId,
    isZeroScopeRestricted,
    ...location,
  };
}

