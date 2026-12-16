import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { hasAllPermissions, hasAnyPermission, hasPermission } from '../../config/permissions';
import { authService } from '../../services/authService';
import { authSessionStore } from '../../services/authSessionStore';
import type {
  ActiveCompanyContextView,
  AuthTokenResponse,
  LoginCommand,
  MembershipSummaryView,
  UserProfileView,
} from '../../types/auth';

export type AuthSessionStatus =
  | 'initializing'
  | 'authenticated'
  | 'unauthenticated'
  | 'expired';

export interface EmployeeAuthState {
  status: AuthSessionStatus;
  user: UserProfileView | null;
  activeCompany: ActiveCompanyContextView | null;
  memberships: MembershipSummaryView[];
  permissions: string[];
  requiresCompanySelection: boolean;
  isSwitchingCompany: boolean;
  sessionMessage: string | null;
}

export interface EmployeeAuthContextValue extends EmployeeAuthState {
  login: (command: LoginCommand) => Promise<AuthTokenResponse>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  restoreSession: () => Promise<string | null>;
  switchCompany: (companyId: string) => Promise<AuthTokenResponse>;
  refreshCompanyContext: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: readonly string[]) => boolean;
  hasAllPermissions: (permissions: readonly string[]) => boolean;
  clearSessionMessage: () => void;
}

const EmployeeAuthContext = createContext<EmployeeAuthContextValue | null>(null);

export interface EmployeeAuthProviderProps {
  children: ReactNode;
  initialState?: Partial<EmployeeAuthState> & { accessToken?: string | null };
  disableAutoRestore?: boolean;
}

export function EmployeeAuthProvider({
  children,
  initialState,
  disableAutoRestore = false,
}: EmployeeAuthProviderProps) {
  const queryClient = useQueryClient();

  const [state, setState] = useState<EmployeeAuthState>(() => {
    const isPortalRoute =
      typeof window !== 'undefined' && window.location.pathname.startsWith('/portal');
    return {
      status:
        initialState?.status ??
        (initialState
          ? 'authenticated'
          : disableAutoRestore || isPortalRoute
            ? 'unauthenticated'
            : 'initializing'),
      user: initialState?.user ?? null,
      activeCompany: initialState?.activeCompany ?? null,
      memberships: initialState?.memberships ?? [],
      permissions:
        initialState?.permissions ??
        initialState?.activeCompany?.permissions ??
        [],
      requiresCompanySelection: initialState?.requiresCompanySelection ?? false,
      isSwitchingCompany: false,
      sessionMessage: initialState?.sessionMessage ?? null,
    };
  });

  const refreshInFlightRef = useRef<Promise<string | null> | null>(null);
  const switchInFlightRef = useRef<Promise<AuthTokenResponse> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (initialState) {
      authSessionStore.setEmployeeSession(
        initialState.accessToken ?? (initialState.status === 'authenticated' ? 'test-token' : null),
        initialState.activeCompany?.companyId ?? null
      );
    }
  }, [initialState]);

  const applyTokenResponse = useCallback(
    async (response: AuthTokenResponse): Promise<AuthTokenResponse> => {
      const nextCompanyId = response.activeCompany?.companyId ?? null;
      authSessionStore.setEmployeeSession(response.accessToken, nextCompanyId);

      let effectivePermissions = response.activeCompany?.permissions ?? [];
      if (response.user.actorType === 'SUPER_ADMIN' && !response.activeCompany) {
        try {
          effectivePermissions = await authService.getMyPermissions();
        } catch {
          effectivePermissions = [];
        }
      }

      if (mountedRef.current) {
        setState({
          status: 'authenticated',
          user: response.user,
          activeCompany: response.activeCompany,
          memberships: response.memberships ?? [],
          permissions: effectivePermissions,
          requiresCompanySelection: response.requiresCompanySelection,
          isSwitchingCompany: false,
          sessionMessage: null,
        });
      }

      return response;
    },
    []
  );

  const clearToUnauthenticated = useCallback(
    (nextStatus: 'unauthenticated' | 'expired', message: string | null = null) => {
      authSessionStore.clearEmployeeSession();
      queryClient.clear();
      if (mountedRef.current) {
        setState({
          status: nextStatus,
          user: null,
          activeCompany: null,
          memberships: [],
          permissions: [],
          requiresCompanySelection: false,
          isSwitchingCompany: false,
          sessionMessage: message,
        });
      }
    },
    [queryClient]
  );

  const restoreSession = useCallback(async (): Promise<string | null> => {
    if (refreshInFlightRef.current) {
      return refreshInFlightRef.current;
    }

    const promise = (async () => {
      try {
        const currentCompanyId = authSessionStore.getEmployeeActiveCompanyId();
        const refreshed = await authService.refresh(currentCompanyId);
        await applyTokenResponse(refreshed);
        return refreshed.accessToken;
      } catch {
        clearToUnauthenticated('unauthenticated');
        return null;
      } finally {
        refreshInFlightRef.current = null;
      }
    })();

    refreshInFlightRef.current = promise;
    return promise;
  }, [applyTokenResponse, clearToUnauthenticated]);

  const handleSessionExpired = useCallback(() => {
    clearToUnauthenticated('expired', 'Your session has expired. Please sign in again.');
  }, [clearToUnauthenticated]);

  useEffect(() => {
    authSessionStore.registerEmployeeHandlers({
      refresh: restoreSession,
      onExpired: handleSessionExpired,
    });
    return () => {
      authSessionStore.registerEmployeeHandlers({ refresh: null, onExpired: null });
    };
  }, [restoreSession, handleSessionExpired]);

  useEffect(() => {
    if (initialState || disableAutoRestore) {
      return;
    }
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
    if (currentPath.startsWith('/portal')) {
      return;
    }
    void restoreSession();
  }, [initialState, disableAutoRestore, restoreSession]);

  const login = useCallback(
    async (command: LoginCommand): Promise<AuthTokenResponse> => {
      const response = await authService.login(command);
      queryClient.clear();
      return applyTokenResponse(response);
    },
    [applyTokenResponse, queryClient]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local session state even if server session already expired
    } finally {
      clearToUnauthenticated('unauthenticated');
    }
  }, [clearToUnauthenticated]);

  const logoutAll = useCallback(async () => {
    try {
      await authService.logoutAll();
    } finally {
      clearToUnauthenticated('unauthenticated', 'Signed out from all active sessions.');
    }
  }, [clearToUnauthenticated]);

  const switchCompany = useCallback(
    async (companyId: string): Promise<AuthTokenResponse> => {
      if (switchInFlightRef.current) {
        return switchInFlightRef.current;
      }

      if (mountedRef.current) {
        setState((prev) => ({ ...prev, isSwitchingCompany: true }));
      }

      const promise = (async () => {
        try {
          const response = await authService.switchActiveCompany({ companyId });
          queryClient.clear();
          return await applyTokenResponse(response);
        } catch (error) {
          if (mountedRef.current) {
            setState((prev) => ({ ...prev, isSwitchingCompany: false }));
          }
          throw error;
        } finally {
          switchInFlightRef.current = null;
        }
      })();

      switchInFlightRef.current = promise;
      return promise;
    },
    [applyTokenResponse, queryClient]
  );

  const refreshCompanyContext = useCallback(async () => {
    if (state.status !== 'authenticated' || !state.user) return;
    if (state.user.actorType === 'SUPER_ADMIN' && !state.activeCompany) {
      const perms = await authService.getMyPermissions();
      if (mountedRef.current) {
        setState((prev) => ({ ...prev, permissions: perms }));
      }
      return;
    }
    const [context, memberships] = await Promise.all([
      authService.getCurrentCompanyContext(),
      authService.listMyMemberships(),
    ]);
    if (mountedRef.current) {
      setState((prev) => ({
        ...prev,
        activeCompany: context,
        memberships,
        permissions: context.permissions,
      }));
    }
  }, [state.status, state.user, state.activeCompany]);

  const clearSessionMessage = useCallback(() => {
    setState((prev) => ({ ...prev, sessionMessage: null }));
  }, []);

  const value = useMemo<EmployeeAuthContextValue>(
    () => ({
      ...state,
      login,
      logout,
      logoutAll,
      restoreSession,
      switchCompany,
      refreshCompanyContext,
      hasPermission: (permission: string) => hasPermission(state.permissions, permission),
      hasAnyPermission: (permissions: readonly string[]) =>
        hasAnyPermission(state.permissions, permissions),
      hasAllPermissions: (permissions: readonly string[]) =>
        hasAllPermissions(state.permissions, permissions),
      clearSessionMessage,
    }),
    [
      state,
      login,
      logout,
      logoutAll,
      restoreSession,
      switchCompany,
      refreshCompanyContext,
      clearSessionMessage,
    ]
  );

  return <EmployeeAuthContext.Provider value={value}>{children}</EmployeeAuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useEmployeeAuth(): EmployeeAuthContextValue {
  const ctx = useContext(EmployeeAuthContext);
  if (!ctx) {
    throw new Error('useEmployeeAuth must be used within EmployeeAuthProvider');
  }
  return ctx;
}

