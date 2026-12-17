import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell, Building2, MapPin, PlusCircle, SlidersHorizontal, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { InfoList } from '../../components/data-display/KpiAndMeta';
import { EmptyState, ErrorState, InlineNotice, Skeleton } from '../../components/feedback';
import { Card, SplitLayout } from '../../components/layout';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { normalizeApiError } from '../../services/apiClient';
import { portalAuthService } from '../../services/portalAuthService';
import { formatDate } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';
import { usePortalAuth } from '../authentication/PortalAuthContext';
import { buildLinkedScopeKey, formatLinkedAddress, resolvePortalErrorKind } from './portalUtils';

export function PortalProfilePage() {
  const navigate = useNavigate();
  const { account, linkedCompanies, selectedCompanyId, selectLinkedCompany } = usePortalAuth();

  const linkedScopeKey = buildLinkedScopeKey(linkedCompanies);

  const profileQuery = useQuery({
    queryKey: ['portal', 'profile', account?.id, linkedScopeKey],
    queryFn: () => portalAuthService.getPortalProfile(),
    enabled: Boolean(account?.id),
  });

  const resolvedAccount = profileQuery.data?.account ?? account;
  const companies = profileQuery.data?.linkedCompanies ?? linkedCompanies;

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const activeCustomerId =
    selectedCustomerId && companies.some((c) => c.customerId === selectedCustomerId)
      ? selectedCustomerId
      : ((companies.find((c) => c.companyId === selectedCompanyId) ?? companies[0])?.customerId ??
        '');

  const linkedCustomerQuery = useQuery({
    queryKey: ['portal', 'customer-detail', account?.id, activeCustomerId],
    queryFn: () => portalAuthService.getLinkedCustomer(activeCustomerId),
    enabled: Boolean(activeCustomerId),
  });

  const addressesQuery = useQuery({
    queryKey: ['portal', 'customer-addresses', account?.id, activeCustomerId],
    queryFn: () => portalAuthService.listLinkedCustomerAddresses(activeCustomerId),
    enabled: Boolean(activeCustomerId),
  });

  if (profileQuery.isLoading && !resolvedAccount) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton variant="card" rows={3} />
        <Skeleton variant="card" rows={3} />
      </div>
    );
  }

  if (profileQuery.isError && !resolvedAccount) {
    const normalized = normalizeApiError(profileQuery.error);
    return (
      <ErrorState
        kind={resolvePortalErrorKind(profileQuery.error)}
        headingAs="h1"
        title="Could not load customer profile"
        description={normalized.message}
        correlationId={normalized.correlationId}
        onRetry={() => void profileQuery.refetch()}
      />
    );
  }

  const accountBadge = getStatusBadgeMeta(resolvedAccount?.accountStatus);
  const selectedCompany =
    companies.find((c) => c.customerId === activeCustomerId) ?? companies[0] ?? null;
  const addresses = addressesQuery.data ?? [];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Profile & Saved Addresses"
        subtitle="View your customer portal account, linked seller profiles, and saved delivery addresses."
        breadcrumbs={[
          { label: 'Overview', to: '/portal' },
          { label: 'Profile & Addresses' },
        ]}
        actions={
          <Button
            variant="outline"
            leadingIcon={SlidersHorizontal}
            onClick={() => navigate('/portal/notifications/preferences')}
          >
            Notification Preferences
          </Button>
        }
      />

      <InlineNotice tone="info">
        Profile editing, password self-change, and self-service address creation or editing are
        read-only in v1 (GAP-05). Contact your seller company administrator to update your
        customer profile or delivery addresses.
      </InlineNotice>

      <SplitLayout
        main={
          <>
            <Card className="flex flex-col gap-4">
              <div className="flex items-center gap-2 border-b border-line-subtle pb-3">
                <User className="h-4 w-4 text-brand" aria-hidden="true" />
                <h2 className="text-base font-semibold text-ink">Portal Account Details</h2>
              </div>

              {resolvedAccount && (
                <InfoList
                  columns={2}
                  items={[
                    { label: 'Full Name', value: resolvedAccount.fullName },
                    { label: 'Email Address', value: resolvedAccount.email },
                    {
                      label: 'Phone Number',
                      value: resolvedAccount.phoneNumber ?? 'Not provided',
                    },
                    {
                      label: 'Account Status',
                      value: <StatusBadge label={accountBadge.label} tone={accountBadge.tone} />,
                    },
                    {
                      label: 'Email Verification',
                      value: (
                        <StatusBadge
                          label={resolvedAccount.emailVerified ? 'Verified' : 'Unverified'}
                          tone={resolvedAccount.emailVerified ? 'success' : 'warning'}
                        />
                      ),
                    },
                  ]}
                />
              )}
            </Card>

            <Card className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle pb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-brand" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-ink">
                    Linked Customer &amp; Delivery Addresses
                  </h2>
                </div>
                {companies.length > 1 && (
                  <div className="min-w-[220px]">
                    <Select
                      aria-label="Select linked seller company"
                      value={activeCustomerId}
                      options={companies.map((c) => ({
                        value: c.customerId,
                        label: `${c.companyName} — ${c.customerName}`,
                      }))}
                      onChange={(e) => {
                        const nextCustomerId = e.target.value;
                        setSelectedCustomerId(nextCustomerId);
                        const match = companies.find((c) => c.customerId === nextCustomerId);
                        if (match) {
                          selectLinkedCompany(match.companyId);
                        }
                      }}
                    />
                  </div>
                )}
              </div>

              {companies.length === 0 ? (
                <EmptyState
                  icon={Building2}
                  title="No linked seller customer records"
                  description="Once a seller links your portal account to a customer record, your customer profile and saved delivery addresses will appear here."
                />
              ) : (
                <div className="flex flex-col gap-4">
                  {linkedCustomerQuery.isLoading ? (
                    <Skeleton variant="text" rows={3} />
                  ) : linkedCustomerQuery.isError ? (
                    <ErrorState
                      kind={resolvePortalErrorKind(linkedCustomerQuery.error)}
                      title="Could not load linked customer profile"
                      description={normalizeApiError(linkedCustomerQuery.error).message}
                    />
                  ) : (
                    linkedCustomerQuery.data && (
                      <div className="rounded-lg border border-line-subtle bg-subtle/40 p-4">
                        <InfoList
                          columns={3}
                          items={[
                            {
                              label: 'Customer Name',
                              value: linkedCustomerQuery.data.customerName,
                            },
                            {
                              label: 'Customer Type',
                              value: linkedCustomerQuery.data.customerType,
                            },
                            {
                              label: 'Customer Status',
                              value: (
                                <StatusBadge
                                  size="sm"
                                  label={getStatusBadgeMeta(linkedCustomerQuery.data.status).label}
                                  tone={getStatusBadgeMeta(linkedCustomerQuery.data.status).tone}
                                />
                              ),
                            },
                            {
                              label: 'Customer Email',
                              value: linkedCustomerQuery.data.email ?? 'Not provided',
                            },
                            {
                              label: 'Customer Phone',
                              value: linkedCustomerQuery.data.phoneNumber ?? 'Not provided',
                            },
                          ]}
                        />
                      </div>
                    )
                  )}

                  {addressesQuery.isLoading ? (
                    <Skeleton variant="card" rows={2} />
                  ) : addressesQuery.isError ? (
                    <ErrorState
                      kind={resolvePortalErrorKind(addressesQuery.error)}
                      title="Could not load saved addresses"
                      description={normalizeApiError(addressesQuery.error).message}
                    />
                  ) : addresses.length === 0 ? (
                    <EmptyState
                      icon={MapPin}
                      title="No saved delivery addresses"
                      description="Your seller has not recorded any delivery addresses for this customer profile yet."
                    />
                  ) : (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {addresses.map((addr) => {
                        const statusMeta = getStatusBadgeMeta(addr.status);
                        return (
                          <div
                            key={addr.id}
                            className="flex flex-col justify-between gap-3 rounded-lg border border-line-subtle bg-surface p-4"
                          >
                            <div className="flex flex-col gap-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-semibold text-ink">
                                    {addr.addressType}
                                  </span>
                                  {addr.isDefault && (
                                    <StatusBadge size="sm" label="DEFAULT" tone="success" />
                                  )}
                                </div>
                                <StatusBadge
                                  size="sm"
                                  label={statusMeta.label}
                                  tone={statusMeta.tone}
                                />
                              </div>
                              <p className="m-0 text-sm text-ink-secondary">
                                {formatLinkedAddress(addr) || 'Address details unavailable'}
                              </p>
                              {addr.addressDescription && (
                                <p className="m-0 text-xs text-ink-muted">
                                  {addr.addressDescription}
                                </p>
                              )}
                            </div>

                            {addr.status === 'ACTIVE' && (
                              <div className="border-t border-line-subtle pt-2.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  leadingIcon={PlusCircle}
                                  onClick={() =>
                                    navigate(
                                      `/portal/orders/new?customerId=${addr.customerId}&addressId=${addr.id}`
                                    )
                                  }
                                >
                                  Use for New Order
                                </Button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </Card>
          </>
        }
        aside={
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-3">
              <div className="flex items-center gap-2 border-b border-line-subtle pb-2.5">
                <Building2 className="h-4 w-4 text-brand" aria-hidden="true" />
                <h2 className="text-base font-semibold text-ink">Linked Companies</h2>
              </div>
              {companies.length === 0 ? (
                <p className="m-0 text-xs text-ink-muted">No seller companies linked yet.</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {companies.map((c) => {
                    const isSelected = selectedCompany?.customerId === c.customerId;
                    const linkBadge = getStatusBadgeMeta(c.linkStatus);
                    return (
                      <li key={c.customerId}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCustomerId(c.customerId);
                            selectLinkedCompany(c.companyId);
                          }}
                          className={`w-full rounded-md border p-3 text-left transition-colors ${
                            isSelected
                              ? 'border-brand bg-brand-tint/60'
                              : 'border-line-subtle bg-surface hover:bg-surface-hover'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-ink">
                              {c.companyName}
                            </span>
                            <StatusBadge
                              size="sm"
                              label={linkBadge.label}
                              tone={linkBadge.tone}
                            />
                          </div>
                          <div className="mt-1 text-xs text-ink-secondary">
                            {c.customerName} ({c.companyCode})
                          </div>
                          <div className="mt-0.5 text-[11px] text-ink-muted">
                            Linked {formatDate(c.linkedAt)}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card className="flex flex-col gap-2">
              <h2 className="text-base font-semibold text-ink">Communication Settings</h2>
              <Link
                to="/portal/notifications"
                className="flex items-center gap-2 rounded-md border border-line-subtle px-3 py-2 text-sm font-medium text-ink hover:bg-surface-hover"
              >
                <Bell className="h-4 w-4 text-brand" aria-hidden="true" />
                Notification Inbox
              </Link>
              <Link
                to="/portal/notifications/preferences"
                className="flex items-center gap-2 rounded-md border border-line-subtle px-3 py-2 text-sm font-medium text-ink hover:bg-surface-hover"
              >
                <SlidersHorizontal className="h-4 w-4 text-brand" aria-hidden="true" />
                Notification Preferences
              </Link>
            </Card>
          </div>
        }
      />
    </div>
  );
}
