import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../../components/common/ErrorBoundary';
import { appRoutes } from '../../routes/router';
import * as healthService from '../../services/healthService';
import { createTestQueryClient } from '../../test/test-utils';

function renderAtRoute(initialEntry: string) {
  const queryClient = createTestQueryClient();
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });

  return render(
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

describe('Phase 15.2 Application Layouts & Route Isolation', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(healthService, 'fetchSystemHealth').mockResolvedValue({
      success: true,
      message: 'OK',
      timestamp: '2026-12-16T06:00:00Z',
      errors: null,
      data: {
        application: 'Enterprise Inventory',
        status: 'UP',
        databaseStatus: 'UP',
        defaultCurrency: 'ETB',
        checkedAt: '2026-12-16T06:00:00Z',
      },
    });
  });

  it('supports Employee Workspace sidebar expand/collapse and mobile drawer without portal/platform links', async () => {
    const user = userEvent.setup();
    renderAtRoute('/');

    expect(await screen.findByText('ETB')).toBeInTheDocument();
    expect(screen.getByText('Employee Workspace')).toBeInTheDocument();

    const sidebar = document.querySelector('aside');
    expect(sidebar).toHaveAttribute('data-collapsed', 'false');

    const collapseButton = screen.getByRole('button', { name: /collapse sidebar/i });
    expect(collapseButton).toHaveAttribute('aria-expanded', 'true');
    await user.click(collapseButton);

    expect(sidebar).toHaveAttribute('data-collapsed', 'true');
    expect(screen.getByRole('button', { name: /expand sidebar/i })).toHaveAttribute(
      'aria-expanded',
      'false'
    );

    // Open mobile navigation drawer
    await user.click(screen.getByRole('button', { name: /open workspace navigation/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /employee workspace mobile navigation/i })).toBeInTheDocument();

    // Close drawer via Escape
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Strict namespace isolation: employee shell must not link to /portal or /platform
    const hrefs = screen.getAllByRole('link').map((el) => el.getAttribute('href') ?? '');
    expect(hrefs.some((href) => href.startsWith('/portal'))).toBe(false);
    expect(hrefs.some((href) => href.startsWith('/platform'))).toBe(false);
  });

  it('renders distinct Platform Administration layout under /platform/* isolated from employee and portal routes', async () => {
    const user = userEvent.setup();
    renderAtRoute('/platform');

    expect(screen.getByRole('heading', { name: /platform administration/i })).toBeInTheDocument();
    expect(screen.getByText('PLATFORM ADMINISTRATION MODE')).toBeInTheDocument();

    // Open mobile drawer on platform layout
    await user.click(screen.getByRole('button', { name: /open platform navigation/i }));
    expect(
      screen.getByRole('navigation', { name: /platform administration mobile navigation/i })
    ).toBeInTheDocument();
    await user.keyboard('{Escape}');

    const hrefs = screen.getAllByRole('link').map((el) => el.getAttribute('href') ?? '');
    expect(hrefs.some((href) => href === '/')).toBe(false);
    expect(hrefs.some((href) => href.startsWith('/portal'))).toBe(false);
    expect(hrefs.some((href) => href.startsWith('/platform'))).toBe(true);
  });

  it('renders isolated Customer Portal layout under /portal/* without employee links, catalog, or returns', async () => {
    const user = userEvent.setup();
    renderAtRoute('/portal');

    expect(screen.getByRole('heading', { name: /customer portal/i })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo', { name: /customer portal footer/i })).toBeInTheDocument();

    // Open mobile drawer on portal layout
    await user.click(screen.getByRole('button', { name: /open customer portal menu/i }));
    expect(
      screen.getByRole('navigation', { name: /customer portal mobile navigation/i })
    ).toBeInTheDocument();
    await user.keyboard('{Escape}');

    const hrefs = screen.getAllByRole('link').map((el) => el.getAttribute('href') ?? '');
    expect(hrefs.some((href) => href === '/')).toBe(false);
    expect(hrefs.some((href) => href.startsWith('/platform'))).toBe(false);
    // Deferred boundaries: no /portal/catalog, /customer-portal/catalog, or returns routes
    expect(hrefs.some((href) => href.includes('catalog'))).toBe(false);
    expect(hrefs.some((href) => href.includes('returns'))).toBe(false);
  });
});

