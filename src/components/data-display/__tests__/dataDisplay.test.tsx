import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Package } from 'lucide-react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { StatusBadge } from '../../common/StatusBadge';
import {
  IdentifierChip,
  LocationBadge,
  MoneyDisplay,
  OrderStatusSummary,
  PaymentStatusDisplay,
  ProductVariantSummary,
  ReturnStatusDisplay,
  ShipmentStatusTimeline,
  StockQuantityIndicator,
} from '../../domain';
import { Alert, EmptyState, ErrorState, ProgressBar, ToastProvider, WorkflowStepper, useToast } from '../../feedback';
import { ContentContainer, DetailPanel, SplitLayout } from '../../layout';
import { Breadcrumbs, Tabs } from '../../navigation';
import { DataTable, KpiCard, Pagination, SummaryStrip, type DataTableColumn } from '../index';

interface SampleRow {
  id: string;
  sku: string;
  qty: number;
}

describe('Categories C, D, E, G, H shared components', () => {
  it('renders DataTable with standard (48px) and compact (40px) row density plus mobile cards', () => {
    const rows: SampleRow[] = [
      { id: '1', sku: 'LAP-016', qty: 120 },
      { id: '2', sku: 'MON-27U', qty: 18 },
    ];
    const columns: DataTableColumn<SampleRow>[] = [
      { id: 'sku', header: 'SKU', accessor: (r) => <IdentifierChip value={r.sku} />, sortable: true },
      { id: 'qty', header: 'On-Hand', accessor: (r) => r.qty, numeric: true },
    ];

    const { rerender } = render(
      <DataTable data={rows} columns={columns} getRowKey={(r) => r.id} density="standard" />
    );

    const standardRows = document.querySelectorAll('tbody tr');
    expect(standardRows).toHaveLength(2);
    expect(standardRows[0]).toHaveAttribute('data-density', 'standard');
    expect(standardRows[0].className).toContain('--table-row-standard');

    rerender(
      <DataTable data={rows} columns={columns} getRowKey={(r) => r.id} density="compact" />
    );
    const compactRows = document.querySelectorAll('tbody tr');
    expect(compactRows[0]).toHaveAttribute('data-density', 'compact');
    expect(compactRows[0].className).toContain('--table-row-compact');

    // Mobile OperationalCardList is also rendered inside md:hidden container
    expect(document.querySelectorAll('article')).toHaveLength(2);
  });

  it('supports Pagination and StatusBadge semantic tones', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <div>
        <StatusBadge label="CONFIRMED" tone="success" />
        <StatusBadge label="PICKING" tone="info" />
        <StatusBadge label="PENDING" tone="warning" />
        <StatusBadge label="FAILED" tone="danger" />
        <StatusBadge label="INACTIVE" tone="neutral" />
        <Pagination
          page={0}
          size={20}
          totalElements={45}
          totalPages={3}
          onPageChange={onPageChange}
        />
      </div>
    );

    expect(screen.getByText('Showing 1–20 of 45 items')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('renders Feedback components (Alert, Toast, ProgressBar, WorkflowStepper, EmptyState, ErrorState)', async () => {
    const user = userEvent.setup();

    function ToastTrigger() {
      const { pushToast } = useToast();
      return (
        <button type="button" onClick={() => pushToast({ title: 'Order saved', tone: 'success' })}>
          Trigger Toast
        </button>
      );
    }

    render(
      <ToastProvider>
        <Alert tone="warning" title="Reservation expiring" correlationId="corr-99" />
        <ProgressBar value={60} max={100} label="Receiving" showValueLabel />
        <WorkflowStepper
          steps={[
            { id: '1', label: 'Picked', status: 'completed' },
            { id: '2', label: 'Packed', status: 'current' },
            { id: '3', label: 'Dispatched', status: 'upcoming' },
          ]}
        />
        <EmptyState title="No pending orders" description="All orders are fulfilled." />
        <ErrorState kind="forbidden" />
        <ToastTrigger />
      </ToastProvider>
    );

    const alerts = screen.getAllByRole('alert');
    expect(alerts[0]).toHaveTextContent('Reservation expiring');
    expect(alerts[1]).toHaveTextContent('Access Restricted');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '60');
    expect(screen.getByText('No pending orders')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Trigger Toast' }));
    expect(screen.getByText('Order saved')).toBeInTheDocument();
  });

  it('renders Navigation (Breadcrumbs, Tabs), Layout (SplitLayout), and Domain primitives', async () => {
    const user = userEvent.setup();
    const onTabChange = vi.fn();

    render(
      <MemoryRouter>
        <ContentContainer variant="workspace">
          <Breadcrumbs items={[{ label: 'Orders', to: '/orders' }, { label: 'ORD-881' }]} />
          <Tabs
            activeId="items"
            onChange={onTabChange}
            items={[
              { id: 'items', label: 'Line Items', count: 2, content: <div>Items panel</div> },
              { id: 'history', label: 'History', content: <div>History panel</div> },
            ]}
          />
          <SummaryStrip>
            <KpiCard label="Pending Picks" value="14" icon={Package} />
          </SummaryStrip>
          <SplitLayout
            main={
              <div className="flex flex-col gap-3">
                <ProductVariantSummary
                  productName="Laptop Pro"
                  variantName="16GB"
                  sku="LAP-016"
                  trackSerial
                />
                <LocationBadge warehouseName="Addis Main" warehouseCode="WH-01" branchName="Addis Branch" />
                <StockQuantityIndicator onHand={120} reserved={15} available={105} mode="inline" />
                <ShipmentStatusTimeline
                  deliveryNumber="DEL-0318"
                  trackingNumber="TRK-991"
                  statusLabel="OUT_FOR_DELIVERY"
                  statusTone="info"
                  variant="portal"
                  entries={[{ id: '1', title: 'Dispatched', timestamp: '2026-12-15', actor: 'Staff User' }]}
                />
                <PaymentStatusDisplay
                  paymentNumber="PAY-101"
                  method="BANK_TRANSFER"
                  statusLabel="RECORDED"
                  statusTone="success"
                  receivedAmount={5000}
                  allocatedAmount={5000}
                  unallocatedAmount={0}
                />
                <ReturnStatusDisplay
                  returnNumber="RET-014"
                  statusLabel="INSPECTED"
                  statusTone="success"
                  restocked={2}
                  damaged={1}
                  quarantined={0}
                  rejected={0}
                />
              </div>
            }
            aside={
              <DetailPanel title="Summary">
                <OrderStatusSummary
                  orderNumber="ORD-881"
                  statusLabel="CONFIRMED"
                  statusTone="success"
                  totalPayable={51750}
                  outstandingBalance={0}
                />
                <MoneyDisplay amount={-500} />
              </DetailPanel>
            }
          />
        </ContentContainer>
      </MemoryRouter>
    );

    expect(screen.getByText('LAP-016')).toBeInTheDocument();
    expect(screen.getByText('Addis Main')).toBeInTheDocument();
    expect(screen.getByText('Dispatched')).toBeInTheDocument();
    // Portal mode hides internal actor name
    expect(screen.queryByText(/by staff user/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /history/i }));
    expect(onTabChange).toHaveBeenCalledWith('history');
  });
});
