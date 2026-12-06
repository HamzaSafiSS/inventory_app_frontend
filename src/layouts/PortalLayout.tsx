import { Link, Outlet } from 'react-router';
import { env } from '../services/env';

export function PortalLayout() {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <nav
        aria-label="Customer portal navigation"
        className="border-b border-slate-200 bg-white px-6 py-4"
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link to="/portal" className="text-lg font-semibold text-slate-900">
            {env.appName} — Customer Portal
          </Link>
          <Link to="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            Employee Workspace
          </Link>
        </div>
      </nav>
      <main className="mx-auto max-w-5xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

