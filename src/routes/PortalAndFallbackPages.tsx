import { Link } from 'react-router';
import { PageHeader } from '../components/common/PageHeader';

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

