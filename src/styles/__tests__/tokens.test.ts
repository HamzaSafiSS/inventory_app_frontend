import { describe, expect, it } from 'vitest';
import indexCss from '../../index.css?raw';
import tokensCss from '../tokens.css?raw';
import {
  BREAKPOINTS,
  CONTROL_HEIGHTS,
  ICON_SIZES,
  ICON_STROKE_WIDTH,
  LAYOUT_DIMENSIONS,
  STATUS_TONE_MAP,
  TABLE_ROW_HEIGHTS,
  VIEWPORT_TIERS,
  Z_INDEX,
  designTokens,
} from '../tokens';

describe('Phase 3.2 design tokens foundation', () => {
  it('enforces approved layout, control, density, and breakpoint constants', () => {
    expect(designTokens.layout.employeeMaxWidth).toBe('1440px');
    expect(designTokens.layout.portalMaxWidth).toBe('1200px');
    expect(designTokens.layout.singleFormMaxWidth).toBe('680px');
    expect(designTokens.layout.sidebarExpanded).toBe('256px');
    expect(designTokens.layout.sidebarCollapsed).toBe('72px');
    expect(designTokens.layout.topbarHeight).toBe('64px');
    expect(designTokens.layout.mobileTouchTargetMin).toBe('44px');

    expect(CONTROL_HEIGHTS.sm).toBe('32px');
    expect(CONTROL_HEIGHTS.md).toBe('40px');
    expect(CONTROL_HEIGHTS.lg).toBe('44px');

    expect(TABLE_ROW_HEIGHTS.standard).toBe('48px');
    expect(TABLE_ROW_HEIGHTS.compact).toBe('40px');

    expect(BREAKPOINTS.md).toBe(768);
    expect(BREAKPOINTS.lg).toBe(1024);
    expect(VIEWPORT_TIERS.mobile).toEqual({ max: 767 });
    expect(VIEWPORT_TIERS.tablet).toEqual({ min: 768, max: 1023 });
    expect(VIEWPORT_TIERS.desktop).toEqual({ min: 1024 });
  });

  it('configures approved lucide-react icon stroke width and size scale', () => {
    expect(ICON_STROKE_WIDTH).toBe(1.75);
    expect(ICON_SIZES).toEqual({
      xs: 14,
      sm: 16,
      md: 20,
      lg: 24,
      xl: 40,
    });
  });

  it('maps status tones to CSS custom properties without duplicating hex values', () => {
    expect(STATUS_TONE_MAP.success.bg).toBe('var(--color-success-bg)');
    expect(STATUS_TONE_MAP.warning.text).toBe('var(--color-warning-text)');
    expect(STATUS_TONE_MAP.danger).toEqual({
      bg: 'var(--color-error-bg)',
      text: 'var(--color-error-text)',
      border: 'var(--color-error-border)',
      solid: 'var(--color-error-solid)',
    });
    expect(STATUS_TONE_MAP.info.border).toBe('var(--color-info-border)');
    expect(STATUS_TONE_MAP.neutral.bg).toBe('var(--color-bg-subtle)');
    expect(Z_INDEX.toast).toBeGreaterThan(Z_INDEX.modal);
  });

  it('defines approved Phase 3.2 CSS custom properties and Tailwind v4 @theme mappings', () => {
    expect(tokensCss).toContain('--color-brand-primary: #11653c;');
    expect(tokensCss).toContain('--color-bg-canvas: #f7f9f8;');
    expect(tokensCss).toContain('--color-bg-portal: #ffffff;');
    expect(tokensCss).toContain('--color-border-control: #7b8797;');
    expect(tokensCss).toContain('--table-row-standard: 3rem;');
    expect(tokensCss).toContain('--table-row-compact: 2.5rem;');
    expect(tokensCss).toContain('--layout-max-workspace: 90rem;');
    expect(tokensCss).toContain('--layout-max-portal: 75rem;');
    expect(tokensCss).toContain('--layout-max-form-single: 42.5rem;');

    expect(indexCss).toContain('@theme');
    expect(indexCss).toContain("'Inter'");
    expect(indexCss).toContain("'JetBrains Mono'");
    expect(indexCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(indexCss).toContain('font-variant-numeric: tabular-nums');
    expect(LAYOUT_DIMENSIONS).toBeDefined();
  });
});

