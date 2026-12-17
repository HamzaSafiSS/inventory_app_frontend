import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Button,
  ButtonGroup,
  Checkbox,
  Combobox,
  CurrencyInput,
  DateRangePicker,
  FileUpload,
  FormField,
  IconButton,
  MultiSelect,
  NumberInput,
  PasswordInput,
  RadioGroup,
  SearchInput,
  Select,
  Switch,
  TextInput,
  Textarea,
} from '../index';

describe('Category A & B UI primitives', () => {
  it('renders Button variants, loading lock, and disabledReason tooltip', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <ButtonGroup>
        <Button variant="primary" leadingIcon={Plus} onClick={onClick}>
          Confirm Order
        </Button>
        <Button variant="destructive" isLoading loadingText="Cancelling...">
          Cancel Order
        </Button>
        <Button
          variant="outline"
          disabled
          disabledReason="Order cannot be cancelled after dispatch"
          onClick={onClick}
        >
          Blocked Action
        </Button>
        <IconButton icon={Trash2} aria-label="Delete row" tooltip="Delete row" />
      </ButtonGroup>
    );

    await user.click(screen.getByRole('button', { name: /confirm order/i }));
    expect(onClick).toHaveBeenCalledTimes(1);

    const loadingBtn = screen.getByRole('button', { name: /cancelling/i });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute('aria-busy', 'true');

    const blockedBtn = screen.getByRole('button', { name: /blocked action/i });
    expect(blockedBtn).toHaveAttribute('aria-disabled', 'true');
    await user.click(blockedBtn);
    expect(onClick).toHaveBeenCalledTimes(1);

    await user.hover(blockedBtn);
    expect(screen.getByRole('tooltip')).toHaveTextContent(/cannot be cancelled after dispatch/i);
  });

  it('wires FormField labels, helper text, and validation errors via aria-describedby', () => {
    render(
      <FormField
        label="SKU Code"
        required
        helperText="Use uppercase letters and hyphens."
        error="SKU is required"
      >
        <TextInput variant="code" placeholder="LAP-016" />
      </FormField>
    );

    const input = screen.getByLabelText(/sku code/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).toHaveClass('font-mono');

    const errorEl = screen.getByRole('alert');
    expect(errorEl).toHaveTextContent('SKU is required');
    expect(input.getAttribute('aria-describedby')).toContain(errorEl.id);
  });

  it('supports PasswordInput visibility toggle, SearchInput clear, and NumberInput stepper', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [search, setSearch] = useState('LAP');
      const [qty, setQty] = useState('2');
      return (
        <div>
          <PasswordInput aria-label="Password" defaultValue="secret" />
          <SearchInput
            aria-label="Search SKUs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
          />
          <NumberInput
            aria-label="Picked quantity"
            variant="stepper"
            min={0}
            max={5}
            value={qty}
            onValueChange={setQty}
          />
          <CurrencyInput aria-label="Unit price" defaultValue="45000.00" />
        </div>
      );
    }

    render(<Harness />);

    const pwInput = screen.getByLabelText('Password');
    expect(pwInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(pwInput).toHaveAttribute('type', 'text');

    const searchBox = screen.getByRole('searchbox', { name: /search skus/i });
    expect(searchBox).toHaveValue('LAP');
    await user.click(screen.getByRole('button', { name: /clear search/i }));
    expect(searchBox).toHaveValue('');

    await user.click(screen.getByRole('button', { name: /increase quantity/i }));
    expect(screen.getByLabelText('Picked quantity')).toHaveValue(3);
  });

  it('supports Select, Checkbox, RadioGroup, Switch, DateRangePicker, MultiSelect, Combobox, Textarea, and FileUpload', async () => {
    const user = userEvent.setup();
    function ComplexFormHarness() {
      const [checked, setChecked] = useState(false);
      const [radio, setRadio] = useState('CASH');
      const [switched, setSwitched] = useState(true);
      const [range, setRange] = useState({ fromDate: '', toDate: '' });
      const [multi, setMulti] = useState<string[]>(['CONFIRMED']);
      const [combo, setCombo] = useState('');
      const [fileRef, setFileRef] = useState('');

      return (
        <div>
          <Select
            aria-label="Channel"
            defaultValue="STAFF"
            options={[
              { value: 'STAFF', label: 'Staff Counter' },
              { value: 'PORTAL', label: 'Customer Portal' },
            ]}
          />
          <Checkbox
            label="Tax Exempt"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
          />
          <RadioGroup
            legend="Payment Method"
            value={radio}
            onChange={setRadio}
            options={[
              { value: 'CASH', label: 'Cash' },
              { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
            ]}
          />
          <Switch
            label="Email Notifications"
            checked={switched}
            onCheckedChange={setSwitched}
          />
          <Switch
            label="Mandatory Security Alert"
            checked
            locked
            onCheckedChange={() => {}}
          />
          <DateRangePicker value={range} onChange={setRange} />
          <MultiSelect
            aria-label="Statuses"
            value={multi}
            onChange={setMulti}
            options={[
              { value: 'CONFIRMED', label: 'Confirmed' },
              { value: 'DISPATCHED', label: 'Dispatched' },
            ]}
          />
          <Combobox
            aria-label="Warehouse lookup"
            value={combo}
            onChange={setCombo}
            options={[
              { value: 'wh-1', label: 'Addis Main WH', subtitle: 'WH-ADD-01' },
              { value: 'wh-2', label: 'Bole Hub WH', subtitle: 'WH-BOL-02' },
            ]}
          />
          <Textarea aria-label="Inspection notes" maxLength={100} showCount defaultValue="Good" />
          <FileUpload
            aria-label="POD signature reference"
            value={fileRef}
            onChange={setFileRef}
          />
        </div>
      );
    }

    render(<ComplexFormHarness />);

    await user.click(screen.getByLabelText('Tax Exempt'));
    expect(screen.getByLabelText('Tax Exempt')).toBeChecked();

    await user.click(screen.getByLabelText('Bank Transfer'));
    expect(screen.getByLabelText('Bank Transfer')).toBeChecked();

    const emailSwitch = screen.getByRole('switch', { name: 'Email Notifications' });
    await user.click(emailSwitch);
    expect(emailSwitch).toHaveAttribute('aria-checked', 'false');

    const lockedSwitch = screen.getByRole('switch', { name: 'Mandatory Security Alert' });
    expect(lockedSwitch).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /today/i }));
    expect(screen.getByLabelText('From date')).not.toHaveValue('');

    const comboInput = screen.getByRole('combobox', { name: 'Warehouse lookup' });
    await user.click(comboInput);
    await user.click(screen.getByRole('option', { name: /addis main wh/i }));
    expect(comboInput).toHaveValue('Addis Main WH');

    expect(screen.getByText(/4 \/ 100/)).toBeInTheDocument();
  });

  it('does not forward isInvalid prop to native DOM wrappers inside FormField', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { container } = render(
      <FormField label="Picked Qty" htmlFor="picked-qty-group" error="Picked quantity is invalid">
        <div id="picked-qty-group" data-testid="stepper-wrapper">
          <Button type="button" size="sm">
            +1
          </Button>
        </div>
      </FormField>
    );

    const wrapper = screen.getByTestId('stepper-wrapper');
    expect(wrapper).not.toHaveAttribute('isinvalid');
    expect(container.querySelector('[isinvalid]')).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent('Picked quantity is invalid');
    expect(errorSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('isInvalid'),
      expect.anything(),
      expect.anything()
    );

    errorSpy.mockRestore();
  });
});

