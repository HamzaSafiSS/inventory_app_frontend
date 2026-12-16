import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ToastProvider } from '../components/feedback/Toast';
import { EmployeeAuthProvider, type EmployeeAuthState } from '../features/authentication/EmployeeAuthContext';
import { PortalAuthProvider, type PortalAuthState } from '../features/authentication/PortalAuthContext';
import { LocationProvider } from '../features/organization/LocationContext';
import { createAppQueryClient } from './queryClient';

const defaultQueryClient = createAppQueryClient();

interface AppProvidersProps {
  children: ReactNode;
  queryClient?: QueryClient;
  employeeAuthInitialState?: Partial<EmployeeAuthState> & { accessToken?: string | null };
  portalAuthInitialState?: Partial<PortalAuthState> & { accessToken?: string | null };
  disableAutoRestore?: boolean;
}

export function AppProviders({
  children,
  queryClient = defaultQueryClient,
  employeeAuthInitialState,
  portalAuthInitialState,
  disableAutoRestore = false,
}: AppProvidersProps) {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <EmployeeAuthProvider
          initialState={employeeAuthInitialState}
          disableAutoRestore={disableAutoRestore}
        >
          <LocationProvider>
            <PortalAuthProvider
              initialState={portalAuthInitialState}
              disableAutoRestore={disableAutoRestore}
            >
              <ToastProvider>{children}</ToastProvider>
            </PortalAuthProvider>
          </LocationProvider>
        </EmployeeAuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
