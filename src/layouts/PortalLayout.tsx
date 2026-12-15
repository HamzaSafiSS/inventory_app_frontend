import { Link, Outlet } from 'react-router';
import { env } from '../services/env';

export function PortalLayout() {
  return (
    <div className="min-h-screen bg-portal text-ink">
      <nav
        aria-label="Customer portal navigation"
        className="flex h-[var(--layout-header-height)] items-center border-b border-line-subtle bg-surface px-4 md:px-6"
      >
        <div className="mx-auto flex w-full max-w-[var(--layout-max-portal)] items-center justify-between">
          <Link to="/portal" className="text-lg font-semibold text-ink">
            {env.appName} — Customer Portal
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium text-ink-secondary">
            <Link to="/portal" className="hover:text-ink">
              Portal Home
            </Link>
          </div>
        </div>
      </nav>
      <main className="mx-auto w-full max-w-[var(--layout-max-portal)] px-4 py-6 md:px-6 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}
