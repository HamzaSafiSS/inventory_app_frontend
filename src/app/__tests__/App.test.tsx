import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ErrorBoundary } from '../../components/common/ErrorBoundary';
import { appRoutes } from '../../routes/router';
import * as healthService from '../../services/healthService';
import { createTestQueryClient } from '../../test/test-utils';

function renderRoute(initialEntry: string) {
  const queryClient = createTestQueryClient();
  const memoryRouter = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });

  return render(
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={memoryRouter} />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

describe('Application foundation routing and health status', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders backend UP status and ETB currency on the foundation status page', async () => {
    vi.spyOn(healthService, 'fetchSystemHealth').mockResolvedValue({
      success: true,
      message: 'Health check completed',
      timestamp: '2026-12-06T09:00:00Z',
      error: null,
      data: {
        application: 'Enterprise Inventory',
        status: 'UP',
        databaseStatus: 'UP',
        defaultCurrency: 'ETB',
        checkedAt: '2026-12-06T09:00:00Z',
      },
    });

    renderRoute('/');

    expect(screen.getByRole('heading', { name: /platform foundation/i })).toBeInTheDocument();
    expect(await screen.findByText('ETB')).toBeInTheDocument();
    expect(screen.getAllByText('UP')).toHaveLength(2);
  });

  it('renders offline alert when backend health check fails', async () => {
    vi.spyOn(healthService, 'fetchSystemHealth').mockRejectedValue(
      new Error('Unable to reach the backend server.')
    );

    renderRoute('/');

    expect(await screen.findByRole('alert')).toHaveTextContent(/backend unreachable/i);
  });

  it('renders the isolated customer portal route group', () => {
    renderRoute('/portal');

    expect(screen.getByRole('heading', { name: /customer portal/i })).toBeInTheDocument();
    expect(screen.getByText(/strictly isolated/i)).toBeInTheDocument();
  });

  it('catches unexpected render errors in ErrorBoundary', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    function BrokenComponent(): never {
      throw new Error('Boom');
    }

    render(
      <ErrorBoundary>
        <BrokenComponent />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/something went wrong/i);
    consoleErrorSpy.mockRestore();
  });
});

