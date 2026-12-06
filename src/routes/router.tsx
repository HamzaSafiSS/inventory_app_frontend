import { Link, createBrowserRouter } from 'react-router';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/common/StatusBadge';
import { useHealthCheck } from '../hooks/useHealthCheck';
import { AppLayout } from '../layouts/AppLayout';
import { PortalLayout } from '../layouts/PortalLayout';
import { env } from '../services/env';

export function FoundationStatusPage() {
  const { data, isLoading, isError, error, refetch } = useHealthCheck();
  const health = data?.data ?? null;

  return (
    <div>
      <PageHeader
        title="Platform Foundation"
        subtitle="Phase 4 environment verification for the Enterprise Inventory & Order Fulfillment SaaS platform."
      />

      <section
        aria-labelledby="backend-connectivity-heading"
        className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="backend-connectivity-heading" className="text-base font-semibold text-slate-900">
              Backend API &amp; Database Connectivity
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Endpoint: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{env.apiBaseUrl}/health</code>
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Refresh Status
          </button>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-4">
          {isLoading && <p className="text-sm text-slate-600">Checking backend health...</p>}

          {isError && (
            <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <div className="flex items-center gap-2">
                <StatusBadge label="OFFLINE" tone="danger" />
                <span className="font-medium">Backend unreachable</span>
              </div>
              <p className="mt-2 text-red-700">
                {error instanceof Error ? error.message : 'Unable to query backend health.'}
              </p>
            </div>
          )}

          {health && (
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-md bg-slate-50 p-3">
                <dt className="text-xs font-medium uppercase text-slate-500">API Status</dt>
                <dd className="mt-1">
                  <StatusBadge
                    label={health.status}
                    tone={health.status === 'UP' ? 'success' : 'warning'}
                  />
                </dd>
              </div>
              <div className="rounded-md bg-slate-50 p-3">
                <dt className="text-xs font-medium uppercase text-slate-500">PostgreSQL</dt>
                <dd className="mt-1">
                  <StatusBadge
                    label={health.databaseStatus}
                    tone={health.databaseStatus === 'UP' ? 'success' : 'danger'}
                  />
                </dd>
              </div>
              <div className="rounded-md bg-slate-50 p-3">
                <dt className="text-xs font-medium uppercase text-slate-500">Default Currency</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900">{health.defaultCurrency}</dd>
              </div>
            </dl>
          )}
        </div>
      </section>
    </div>
  );
}

export function CustomerPortalFoundationPage() {
  return (
    <div>
      <PageHeader
        title="Customer Portal"
        subtitle="Isolated customer portal route group and layout foundation. Authentication and catalog browsing follow in later phases."
      />
      <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-700 shadow-xs">
        Customer portal identities remain strictly isolated from internal employee permissions.
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-8 text-center shadow-xs">
      <h1 className="text-xl font-semibold text-slate-900">Page not found</h1>
      <p className="mt-2 text-sm text-slate-600">The requested route does not exist in this application.</p>
      <Link
        to="/"
        className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
      >
        Return to Platform Status
      </Link>
    </div>
  );
}

export const appRoutes = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <FoundationStatusPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/portal',
    element: <PortalLayout />,
    children: [{ index: true, element: <CustomerPortalFoundationPage /> }],
  },
];

export const router = createBrowserRouter(appRoutes);

