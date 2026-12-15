import { Link, Outlet } from 'react-router';
import { env } from '../services/env';

export function AppLayout() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <nav
        aria-label="Employee workspace navigation"
        className="flex h-[var(--layout-header-height)] items-center border-b border-line-subtle bg-surface px-4 md:px-6"
      >
        <div className="mx-auto flex w-full max-w-[var(--layout-max-workspace)] items-center justify-between">
          <Link to="/" className="text-lg font-semibold text-ink">
            {env.appName}
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium text-ink-secondary">
            <Link to="/" className="hover:text-ink">
              Platform Status
            </Link>
          </div>
        </div>
      </nav>
      <main className="mx-auto w-full max-w-[var(--layout-max-workspace)] px-4 py-6 md:px-6 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}
