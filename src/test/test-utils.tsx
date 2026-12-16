import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { EmployeeAuthProvider, type EmployeeAuthState } from '../features/authentication/EmployeeAuthContext';
import { PortalAuthProvider, type PortalAuthState } from '../features/authentication/PortalAuthContext';
import { LocationProvider } from '../features/organization/LocationContext';

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

interface WrapperProps {
  children: ReactNode;
}

export function renderWithProviders(
  ui: ReactElement,
  {
    initialEntries = ['/'],
    employeeAuthInitialState,
    portalAuthInitialState,
    ...options
  }: RenderOptions & {
    initialEntries?: string[];
    employeeAuthInitialState?: Partial<EmployeeAuthState> & { accessToken?: string | null };
    portalAuthInitialState?: Partial<PortalAuthState> & { accessToken?: string | null };
  } = {}
) {
  const queryClient = createTestQueryClient();

  function TestProviders({ children }: WrapperProps) {
    return (
      <QueryClientProvider client={queryClient}>
        <EmployeeAuthProvider
          initialState={employeeAuthInitialState}
          disableAutoRestore={!employeeAuthInitialState}
        >
          <LocationProvider>
            <PortalAuthProvider
              initialState={portalAuthInitialState}
              disableAutoRestore={!portalAuthInitialState}
            >
              <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
            </PortalAuthProvider>
          </LocationProvider>
        </EmployeeAuthProvider>
      </QueryClientProvider>
    );
  }

  return render(ui, { wrapper: TestProviders, ...options });
}
