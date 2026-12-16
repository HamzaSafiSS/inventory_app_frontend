import { Link } from 'react-router';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/common/StatusBadge';
import { Card } from '../components/layout/Card';

export function CustomerPortalFoundationPage() {
  return (
    <div>
      <PageHeader
        title="Customer Portal"
        subtitle="Isolated customer portal route group and authentication foundation. Order and tracking workflows follow in later phases."
        badge={<StatusBadge label="Portal Shell" tone="info" />}
      />
      <Card>
        <p className="text-sm text-ink-secondary">
          Customer portal identities remain strictly isolated from internal employee permissions.
        </p>
      </Card>
    </div>
  );
}

export function PlatformFoundationPage() {
  return (
    <div>
      <PageHeader
        title="Platform Administration"
        subtitle="Isolated platform administration layout foundation under /platform/*. Platform operations follow in later phases."
        badge={<StatusBadge label="Platform Mode" tone="neutral" />}
      />
      <Card>
        <p className="text-sm text-ink-secondary">
          Platform administration routes remain separated from company tenant workspaces and the customer portal.
        </p>
      </Card>
    </div>
  );
}

export function ModuleRoutePlaceholderPage({
  title,
  description,
  requiredPermission,
}: {
  title: string;
  description?: string;
  requiredPermission?: string;
}) {
  return (
    <div>
      <PageHeader
        title={title}
        subtitle={
          description ??
          'Permission-protected workspace route shell. Operational screens are scheduled in Phases 15.4–15.8.'
        }
        badge={<StatusBadge label="Authorized Route Shell" tone="success" />}
      />
      <Card>
        <p className="text-sm text-ink-secondary">
          Access verified for this workspace route
          {requiredPermission ? ` (${requiredPermission})` : ''}. Full module workflows follow in subsequent phases.
        </p>
      </Card>
    </div>
  );
}

export function NotFoundPage({
  returnTo = '/',
  returnLabel = 'Return to Workspace Status',
}: {
  returnTo?: string;
  returnLabel?: string;
}) {
  return (
    <Card className="p-8 text-center">
      <h1 className="text-xl font-semibold text-ink">Page not found</h1>
      <p className="mt-2 text-sm text-ink-secondary">
        The requested route does not exist in this shell yet.
      </p>
      <Link
        to={returnTo}
        className="mt-4 inline-flex min-h-[var(--control-height-md)] items-center justify-center rounded-md bg-brand-secondary px-4 py-2 text-sm font-medium text-ink-inverse hover:bg-brand-secondary-hover"
      >
        {returnLabel}
      </Link>
    </Card>
  );
}
