import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../../ui/Button';
import { ConfirmationDialog, Drawer, DropdownMenu, Modal, Popover } from '../index';

describe('Category F overlays & Solution 3 accessibility contract', () => {
  it('traps focus in Modal, sets background inert, closes on Escape, and restores focus', async () => {
    const user = userEvent.setup();

    function ModalHarness() {
      const [open, setOpen] = useState(false);
      const firstInputRef = useRef<HTMLInputElement>(null);
      return (
        <div id="root">
          <main>
            <Button onClick={() => setOpen(true)}>Open Form Modal</Button>
          </main>
          <Modal
            open={open}
            onClose={() => setOpen(false)}
            title="Edit Reference"
            description="Update attachment reference."
            initialFocusRef={firstInputRef}
            footer={
              <>
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={() => setOpen(false)}>Save</Button>
              </>
            }
          >
            <input ref={firstInputRef} aria-label="Reference input" />
          </Modal>
        </div>
      );
    }

    render(<ModalHarness />);

    const trigger = screen.getByRole('button', { name: /open form modal/i });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: /edit reference/i });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(document.getElementById('root')).toHaveAttribute('inert');
    expect(document.getElementById('root')).toHaveAttribute('aria-hidden', 'true');

    await waitFor(() => {
      expect(screen.getByLabelText('Reference input')).toHaveFocus();
    });

    // Tab cycles through modal controls without escaping to background
    await user.tab();
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close modal' })).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText('Reference input')).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.getElementById('root')).not.toHaveAttribute('inert');

    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
  });

  it('enforces safe Cancel initial focus, mandatory reason validation, and loading Escape lock on ConfirmationDialog', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    function ConfirmHarness() {
      const [open, setOpen] = useState(false);
      const [loading, setLoading] = useState(false);
      return (
        <div>
          <main>
            <Button onClick={() => setOpen(true)}>Cancel Order Action</Button>
          </main>
          <ConfirmationDialog
            open={open}
            onClose={() => setOpen(false)}
            onConfirm={async (reason) => {
              onConfirm(reason);
              setLoading(true);
            }}
            title="Cancel Sales Order"
            impactSummary="Releases all reserved stock immediately."
            confirmLabel="Confirm Cancellation"
            requireReason
            isLoading={loading}
          />
        </div>
      );
    }

    render(<ConfirmHarness />);
    await user.click(screen.getByRole('button', { name: /cancel order action/i }));

    const alertDialog = screen.getByRole('alertdialog', { name: /cancel sales order/i });
    expect(alertDialog).toHaveAttribute('aria-modal', 'true');
    expect(alertDialog).toHaveAccessibleDescription('Releases all reserved stock immediately.');

    // Initial focus must land strictly on safe Cancel button
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    });

    // Submitting without mandatory reason focuses textarea and blocks confirm
    await user.click(screen.getByRole('button', { name: 'Confirm Cancellation' }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/reason is required/i);
    expect(screen.getByLabelText(/reason/i)).toHaveFocus();

    // Provide reason and submit
    await user.type(screen.getByLabelText(/reason/i), 'Customer requested cancellation');
    await user.click(screen.getByRole('button', { name: 'Confirm Cancellation' }));
    expect(onConfirm).toHaveBeenCalledWith('Customer requested cancellation');

    // While loading, Escape must be blocked and buttons disabled
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
  });

  it('falls back focus to <main> when triggering button unmounts after confirmation', async () => {
    const user = userEvent.setup();

    function DetachedTriggerHarness() {
      const [cancelled, setCancelled] = useState(false);
      const [open, setOpen] = useState(false);
      return (
        <main>
          {!cancelled && <Button onClick={() => setOpen(true)}>Cancel Order</Button>}
          {cancelled && <p>Order cancelled</p>}
          <ConfirmationDialog
            open={open}
            onClose={() => setOpen(false)}
            onConfirm={() => {
              setCancelled(true);
              setOpen(false);
            }}
            title="Confirm Cancel"
            impactSummary="Cancels order."
            confirmLabel="Confirm"
          />
        </main>
      );
    }

    render(<DetachedTriggerHarness />);
    await user.click(screen.getByRole('button', { name: 'Cancel Order' }));
    await user.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(screen.getByText('Order cancelled')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('main')).toHaveFocus();
    });
  });

  it('supports Drawer, DropdownMenu arrow navigation, and Popover dismissal', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();

    function OverlayBundleHarness() {
      const [drawerOpen, setDrawerOpen] = useState(false);
      return (
        <div>
          <Button onClick={() => setDrawerOpen(true)}>Open Drawer</Button>
          <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Filter Drawer">
            <p>Drawer body</p>
          </Drawer>

          <DropdownMenu
            trigger={<Button variant="outline">Row Menu</Button>}
            items={[
              { id: 'view', label: 'View Details' },
              { id: 'edit', label: 'Edit Item', onSelect: onEdit },
            ]}
          />

          <Popover trigger={<Button variant="outline">Open Info</Button>}>
            {({ close }) => (
              <div>
                <p>Popover content</p>
                <Button size="sm" onClick={close}>
                  Done
                </Button>
              </div>
            )}
          </Popover>
        </div>
      );
    }

    render(<OverlayBundleHarness />);

    await user.click(screen.getByRole('button', { name: 'Open Drawer' }));
    expect(screen.getByRole('dialog', { name: 'Filter Drawer' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Filter Drawer' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Drawer' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Row Menu' }));
    expect(screen.getByRole('menuitem', { name: 'View Details' })).toHaveFocus();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onEdit).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Open Info' }));
    expect(screen.getByText('Popover content')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByText('Popover content')).not.toBeInTheDocument();
  });

  it('supports DropdownMenu keyboard open via ArrowDown, End/Home navigation, and Escape trigger focus restore', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();

    render(
      <DropdownMenu
        trigger={<Button variant="outline">Actions</Button>}
        items={[
          { id: 'view', label: 'View' },
          { id: 'disabled', label: 'Locked', disabled: true },
          { id: 'delete', label: 'Delete', onSelect: onDelete },
        ]}
      />
    );

    const trigger = screen.getByRole('button', { name: 'Actions' });
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'View' })).toHaveFocus();

    await user.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus();

    await user.keyboard('{Home}');
    expect(screen.getByRole('menuitem', { name: 'View' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.keyboard('{ArrowUp}{Enter}');
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('gives Popover an accessible label, closes on Escape, and restores trigger focus', async () => {
    const user = userEvent.setup();

    render(
      <Popover
        ariaLabel="Quick warehouse details"
        trigger={<Button variant="outline">Details</Button>}
      >
        <span>Active branch details</span>
      </Popover>
    );

    const trigger = screen.getByRole('button', { name: 'Details' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Quick warehouse details' });
    expect(dialog).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Quick warehouse details' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('locks Modal Escape dismissal while isLoading is true', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <Modal open onClose={onClose} isLoading title="Saving Transfer">
        <p>Submitting stock transfer…</p>
      </Modal>
    );

    await user.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /close modal/i })).toBeDisabled();
  });
});

