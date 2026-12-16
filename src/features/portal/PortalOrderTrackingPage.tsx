import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, MapPin, Package, Truck } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { InfoList } from '../../components/data-display/KpiAndMeta';
import { IdentifierChip } from '../../components/domain/IdentifierChip';
import { ShipmentStatusTimeline } from '../../components/domain/ShipmentStatusTimeline';
import { EmptyState, ErrorState, InlineNotice, Skeleton } from '../../components/feedback';
import { Card } from '../../components/layout';
import { Button } from '../../components/ui/Button';
import { normalizeApiError } from '../../services/apiClient';
import { portalService } from '../../services/portalService';
import { formatDateTime } from '../../utils/formatters';
import { getStatusBadgeMeta } from '../../utils/statusBadges';
import { usePortalAuth } from '../authentication/PortalAuthContext';
import { buildPortalShipmentSteps, resolvePortalErrorKind } from './portalUtils';

export function PortalOrderTrackingPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { account, linkedCompanies } = usePortalAuth();

  const trackingQuery = useQuery({
    queryKey: ['portal', 'orders', 'tracking', account?.id, orderId],
    queryFn: () => portalService.getPortalOrderTracking(orderId!),
    enabled: Boolean(account?.id) && Boolean(orderId),
  });

  if (trackingQuery.isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton variant="card" rows={2} />
        <Skeleton variant="card" rows={4} />
      </div>
    );
  }

  if (trackingQuery.isError || !trackingQuery.data) {
    const err = trackingQuery.error;
    const normalized = err ? normalizeApiError(err) : null;
    const kind = err ? resolvePortalErrorKind(err) : 'not-found';
    return (
      <ErrorState
        kind={kind}
        title={
          kind === 'forbidden'
            ? 'Tracking Access Restricted'
            : kind === 'not-found'
              ? 'Order Tracking Not Found'
              : 'Could Not Load Tracking'
        }
        description={
          kind === 'forbidden'
            ? 'You can only view shipment tracking for orders linked to your customer portal account.'
            : kind === 'not-found' && linkedCompanies.length > 1
              ? 'Shipment tracking could not be found. Note that tracking lookup currently supports orders under your primary linked seller company.'
              : normalized?.message ?? 'Shipment tracking is currently unavailable.'
        }
        correlationId={normalized?.correlationId}
        onRetry={kind === 'server' || kind === 'network' ? () => void trackingQuery.refetch() : undefined}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            {orderId && (
              <Button variant="outline" onClick={() => navigate(`/portal/orders/${orderId}`)}>
                Back to Order Details
              </Button>
            )}
            <Button variant="outline" onClick={() => navigate('/portal/orders')}>
              Back to My Orders
            </Button>
          </div>
        }
      />
    );
  }

  const tracking = trackingQuery.data;
  const orderBadge = getStatusBadgeMeta(tracking.orderStatus);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={`Tracking — ${tracking.orderNumber}`}
        subtitle="Customer-safe delivery progress and shipment milestones."
        breadcrumbs={[
          { label: 'Overview', to: '/portal' },
          { label: 'My Orders', to: '/portal/orders' },
          { label: tracking.orderNumber, to: `/portal/orders/${tracking.orderId}` },
          { label: 'Tracking' },
        ]}
        badge={<StatusBadge label={orderBadge.label} tone={orderBadge.tone} />}
        actions={
          <Button
            variant="outline"
            leadingIcon={ArrowLeft}
            onClick={() => navigate(`/portal/orders/${tracking.orderId}`)}
          >
            Back to Order Details
          </Button>
        }
      />

      <Card className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <MapPin className="h-4 w-4 text-brand" aria-hidden="true" />
          <span>Order &amp; Destination Summary</span>
        </div>
        <InfoList
          columns={3}
          items={[
            {
              label: 'Order Number',
              value: <IdentifierChip value={tracking.orderNumber} />,
            },
            {
              label: 'Order Placed',
              value: formatDateTime(tracking.createdAt),
            },
            {
              label: 'Confirmed',
              value: tracking.confirmedAt ? formatDateTime(tracking.confirmedAt) : 'Not yet confirmed',
            },
            {
              label: 'Delivery Destination',
              value: tracking.deliveryAddressSnapshot ?? 'No delivery address recorded',
            },
          ]}
        />
      </Card>

      {tracking.shipments.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No shipment tracking available yet"
          description="Your order has not been assigned to a shipment yet. Check back once fulfillment and dispatch begin."
          action={
            <Button variant="outline" onClick={() => navigate(`/portal/orders/${tracking.orderId}`)}>
              View Order Details
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-5">
          {tracking.shipments.length > 1 && (
            <InlineNotice tone="info">
              This order includes {tracking.shipments.length} shipments. Progress for each shipment
              is shown separately below.
            </InlineNotice>
          )}

          {tracking.shipments.map((shipment) => {
            const shipmentBadge = getStatusBadgeMeta(shipment.deliveryStatus);
            const steps = buildPortalShipmentSteps(shipment);

            return (
              <div key={shipment.deliveryId} className="flex flex-col gap-3">
                <ShipmentStatusTimeline
                  variant="portal"
                  deliveryNumber={shipment.deliveryNumber}
                  trackingNumber={shipment.trackingNumber ?? undefined}
                  statusLabel={shipmentBadge.label}
                  statusTone={shipmentBadge.tone}
                  steps={steps}
                />

                <Card className="flex flex-col gap-4">
                  <InfoList
                    columns={3}
                    items={[
                      ...(shipment.scheduledAt
                        ? [
                            {
                              label: 'Scheduled Delivery',
                              value: formatDateTime(shipment.scheduledAt),
                            },
                          ]
                        : []),
                      {
                        label: 'In Transit Since',
                        value: shipment.startedAt
                          ? formatDateTime(shipment.startedAt)
                          : 'Pending dispatch',
                      },
                      {
                        label: 'Delivered At',
                        value: shipment.deliveredAt
                          ? formatDateTime(shipment.deliveredAt)
                          : 'Not yet delivered',
                      },
                      {
                        label: 'Delivery Destination',
                        value:
                          shipment.deliveryAddressSnapshot ??
                          tracking.deliveryAddressSnapshot ??
                          'Not specified',
                      },
                    ]}
                  />

                  {shipment.proofOfDelivery && (
                    <div className="flex items-start gap-3 rounded-lg border border-status-success-border bg-status-success-bg p-3.5 text-status-success-text">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                      <div className="flex flex-col gap-0.5 text-sm">
                        <span className="font-semibold">Proof of Delivery Confirmed</span>
                        <span>
                          Received by: <strong>{shipment.proofOfDelivery.receivedByName}</strong>
                        </span>
                        <span className="text-xs">
                          Confirmed at: {formatDateTime(shipment.proofOfDelivery.confirmedAt)}
                        </span>
                      </div>
                    </div>
                  )}

                  {shipment.attempts.length > 0 && (
                    <div className="flex flex-col gap-2 border-t border-line-subtle pt-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                        <Package className="h-4 w-4 text-brand" aria-hidden="true" />
                        <span>Delivery Attempts</span>
                      </div>
                      <ul className="m-0 flex list-none flex-col gap-2 p-0">
                        {shipment.attempts.map((attempt) => {
                          const outcomeBadge = getStatusBadgeMeta(attempt.outcome);
                          return (
                            <li
                              key={`${shipment.deliveryId}-attempt-${attempt.attemptNumber}`}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line-subtle bg-subtle/40 px-3 py-2 text-xs"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-ink">
                                  Attempt #{attempt.attemptNumber}
                                </span>
                                <StatusBadge
                                  size="sm"
                                  label={outcomeBadge.label}
                                  tone={outcomeBadge.tone}
                                />
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-ink-secondary">
                                <span>Attempted: {formatDateTime(attempt.attemptedAt)}</span>
                                {attempt.nextAttemptAt && (
                                  <span>
                                    Next attempt: {formatDateTime(attempt.nextAttemptAt)}
                                  </span>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

