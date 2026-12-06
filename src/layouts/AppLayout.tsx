import { Link, Outlet } from 'react-router';
import { env } from '../services/env';

export function AppLayout() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <nav
        aria-label="Employee workspace navigation"
        className="border-b border-slate-200 bg-white px-6 py-4"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link to="/" className="text-lg font-semibold text-slate-900">
            {env.appName}
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium text-slate-600">
            <Link to="/" className="hover:text-slate-900">
              Platform Status
            </Link>
            <Link to="/portal" className="hover:text-slate-900">
              Customer Portal
            </Link>
          </div>
        </div>
      </nav>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

