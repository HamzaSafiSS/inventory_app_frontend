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
import { authSessionStore } from '../../services/authSessionStore';
import { portalAuthService } from '../../services/portalAuthService';
import type {
  CustomerAccountView,
  CustomerAuthTokenResponse,
  LinkedCompanyView,
  LoginCustomerAccountCommand,
  RegisterCustomerAccountCommand,
} from '../../types/auth';
import type { AuthSessionStatus } from './EmployeeAuthContext';

export interface PortalAuthState {
  status: AuthSessionStatus;
  account: CustomerAccountView | null;
  linkedCompanies: LinkedCompanyView[];
  selectedCompanyId: string | null;
  isLoadingCompanies: boolean;
  sessionMessage: string | null;
}

export interface PortalAuthContextValue extends PortalAuthState {
  login: (command: LoginCustomerAccountCommand) => Promise<CustomerAuthTokenResponse>;
  register: (command: RegisterCustomerAccountCommand) => Promise<CustomerAccountView>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<string | null>;
  selectLinkedCompany: (companyId: string) => void;
  clearSessionMessage: () => void;
}

const PortalAuthContext = createContext<PortalAuthContextValue | null>(null);

export interface PortalAuthProviderProps {
  children: ReactNode;
  initialState?: Partial<PortalAuthState> & { accessToken?: string | null };
  disableAutoRestore?: boolean;
}

export function PortalAuthProvider({
  children,
  initialState,
  disableAutoRestore = false,
}: PortalAuthProviderProps) {
  const queryClient = useQueryClient();

  const [state, setState] = useState<PortalAuthState>(() => {
    const isPortalRoute =
      typeof window !== 'undefined' && window.location.pathname.startsWith('/portal');
    return {
      status:
        initialState?.status ??
        (initialState
          ? 'authenticated'
          : disableAutoRestore || !isPortalRoute
            ? 'unauthenticated'
            : 'initializing'),
      account: initialState?.account ?? null,
      linkedCompanies: initialState?.linkedCompanies ?? [],
      selectedCompanyId:
        initialState?.selectedCompanyId ?? initialState?.linkedCompanies?.[0]?.companyId ?? null,
      isLoadingCompanies: false,
      sessionMessage: initialState?.sessionMessage ?? null,
    };
  });

  const refreshInFlightRef = useRef<Promise<string | null> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (initialState) {
      authSessionStore.setPortalSession(
        initialState.accessToken ?? (initialState.status === 'authenticated' ? 'test-portal-token' : null)
      );
    }
  }, [initialState]);

  const applyAuthTokenResponse = useCallback(
    async (response: CustomerAuthTokenResponse): Promise<CustomerAuthTokenResponse> => {
      authSessionStore.setPortalSession(response.accessToken);

      let companies: LinkedCompanyView[];
      try {
        companies = await portalAuthService.listLinkedCompanies();
      } catch {
        companies = [];
      }

      if (mountedRef.current) {
        setState({
          status: 'authenticated',
          account: response.account,
          linkedCompanies: companies,
          selectedCompanyId: companies[0]?.companyId ?? null,
          isLoadingCompanies: false,
          sessionMessage: null,
        });
      }

      return response;
    },
    []
  );

  const clearToUnauthenticated = useCallback(
    (nextStatus: 'unauthenticated' | 'expired', message: string | null = null) => {
      authSessionStore.clearPortalSession();
      queryClient.clear();
      if (mountedRef.current) {
        setState({
          status: nextStatus,
          account: null,
          linkedCompanies: [],
          selectedCompanyId: null,
          isLoadingCompanies: false,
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
        const refreshed = await portalAuthService.refresh();
        await applyAuthTokenResponse(refreshed);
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
  }, [applyAuthTokenResponse, clearToUnauthenticated]);

  const handleSessionExpired = useCallback(() => {
    clearToUnauthenticated('expired', 'Your customer portal session has expired. Please sign in again.');
  }, [clearToUnauthenticated]);

  useEffect(() => {
    authSessionStore.registerPortalHandlers({
      refresh: restoreSession,
      onExpired: handleSessionExpired,
    });
    return () => {
      authSessionStore.registerPortalHandlers({ refresh: null, onExpired: null });
    };
  }, [restoreSession, handleSessionExpired]);

  useEffect(() => {
    if (initialState || disableAutoRestore) {
      return;
    }
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
    if (!currentPath.startsWith('/portal')) {
      return;
    }
    void restoreSession();
  }, [initialState, disableAutoRestore, restoreSession]);

  const login = useCallback(
    async (command: LoginCustomerAccountCommand): Promise<CustomerAuthTokenResponse> => {
      const response = await portalAuthService.login(command);
      queryClient.clear();
      return applyAuthTokenResponse(response);
    },
    [applyAuthTokenResponse, queryClient]
  );

  const register = useCallback(async (command: RegisterCustomerAccountCommand) => {
    return portalAuthService.register(command);
  }, []);

  const logout = useCallback(async () => {
    try {
      await portalAuthService.logout();
    } catch {
      // Clear local session state even if server session already expired
    } finally {
      clearToUnauthenticated('unauthenticated');
    }
  }, [clearToUnauthenticated]);

  const selectLinkedCompany = useCallback((companyId: string) => {
    setState((prev) => {
      const exists = prev.linkedCompanies.some((c) => c.companyId === companyId);
      if (!exists) return prev;
      return { ...prev, selectedCompanyId: companyId };
    });
  }, []);

  const clearSessionMessage = useCallback(() => {
    setState((prev) => ({ ...prev, sessionMessage: null }));
  }, []);

  const value = useMemo<PortalAuthContextValue>(
    () => ({
      ...state,
      login,
      register,
      logout,
      restoreSession,
      selectLinkedCompany,
      clearSessionMessage,
    }),
    [state, login, register, logout, restoreSession, selectLinkedCompany, clearSessionMessage]
  );

  return <PortalAuthContext.Provider value={value}>{children}</PortalAuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePortalAuth(): PortalAuthContextValue {
  const ctx = useContext(PortalAuthContext);
  if (!ctx) {
    throw new Error('usePortalAuth must be used within PortalAuthProvider');
  }
  return ctx;
}

