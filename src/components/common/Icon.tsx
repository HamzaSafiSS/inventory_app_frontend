import type { LucideIcon, LucideProps } from 'lucide-react';
import { ICON_SIZES, ICON_STROKE_WIDTH, type IconSize } from '../../styles/tokens';
import { cn } from '../../utils/cn';

export interface IconProps extends Omit<LucideProps, 'size' | 'strokeWidth'> {
  /** Lucide icon component to render. */
  icon: LucideIcon;
  /** Phase 3.2 semantic icon size (`xs`: 14px, `sm`: 16px, `md`: 20px, `lg`: 24px, `xl`: 40px). */
  size?: IconSize;
  /** Outline stroke width; defaults to the approved 1.75px Phase 3.2/3.3 convention. */
  strokeWidth?: number;
  /** Accessible label when the icon conveys standalone meaning (omits `aria-hidden`). */
  label?: string;
}

/**
 * Standardized `lucide-react` wrapper enforcing the approved 1.75px outline stroke
 * and Phase 3.2 size scale across workspace and customer portal views.
 */
export function Icon({
  icon: LucideComponent,
  size = 'sm',
  strokeWidth = ICON_STROKE_WIDTH,
  label,
  className,
  ...rest
}: IconProps) {
  const pixelSize = ICON_SIZES[size];
  const isDecorative = !label;

  return (
    <LucideComponent
      size={pixelSize}
      strokeWidth={strokeWidth}
      aria-hidden={isDecorative ? true : undefined}
      aria-label={label}
      role={label ? 'img' : undefined}
      className={cn('shrink-0', className)}
      {...rest}
    />
  );
}

