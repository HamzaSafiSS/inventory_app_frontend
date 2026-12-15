import { render, screen } from '@testing-library/react';
import { Package } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { Icon } from '../Icon';

describe('Icon wrapper (lucide-react 1.75px foundation)', () => {
  it('renders decorative icons with default 1.75px stroke, 16px sm size, and aria-hidden', () => {
    const { container } = render(<Icon icon={Package} />);
    const svg = container.querySelector('svg');

    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('width', '16');
    expect(svg).toHaveAttribute('height', '16');
    expect(svg).toHaveAttribute('stroke-width', '1.75');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('supports semantic size scale and accessible label for standalone icons', () => {
    render(<Icon icon={Package} size="lg" label="Inventory package" />);
    const svg = screen.getByRole('img', { name: 'Inventory package' });

    expect(svg).toHaveAttribute('width', '24');
    expect(svg).toHaveAttribute('height', '24');
    expect(svg).toHaveAttribute('stroke-width', '1.75');
    expect(svg).not.toHaveAttribute('aria-hidden');
  });
});

