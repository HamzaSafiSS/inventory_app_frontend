/**
 * TypeScript Design-System Token References (Phase 3.2 & 3.3 Baseline)
 *
 * CSS custom properties in `src/styles/tokens.css` and `src/index.css` remain the
 * single source of truth for visual styling values. This module provides typed
 * CSS-variable references and structural layout/dimension constants for TypeScript
 * consumers without duplicating raw hex color palettes.
 */

export type ControlSize = 'sm' | 'md' | 'lg';
export type TableDensity = 'standard' | 'compact';
export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type BreakpointTier = 'mobile' | 'tablet' | 'desktop';

export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export const BREAKPOINT_VALUES = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const;

export const VIEWPORT_TIERS = {
  mobile: { max: 767 },
  tablet: { min: 768, max: 1023 },
  desktop: { min: 1024 },
} as const;

export const CONTROL_HEIGHTS: Record<ControlSize, string> = {
  sm: '32px',
  md: '40px',
  lg: '44px',
} as const;

export const TABLE_ROW_HEIGHTS: Record<TableDensity, string> = {
  standard: '48px',
  compact: '40px',
} as const;

export const LAYOUT_DIMENSIONS = {
  sidebarExpanded: '256px',
  sidebarCollapsed: '72px',
  topbarHeight: '64px',
  employeeMaxWidth: '1440px',
  portalMaxWidth: '1200px',
  singleFormMaxWidth: '680px',
  splitFormMaxWidth: '1280px',
  mobileTouchTargetMin: '44px',
} as const;

export const ICON_STROKE_WIDTH = 1.75 as const;

export const ICON_SIZES: Record<IconSize, number> = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 40,
} as const;

export const Z_INDEX = {
  base: 0,
  sticky: 10,
  header: 20,
  dropdown: 30,
  drawer: 40,
  modal: 50,
  toast: 60,
} as const;

export const FONT_STACKS = {
  sans: 'var(--font-sans)',
  mono: 'var(--font-mono)',
} as const;

export const SEMANTIC_COLOR_VARS = {
  brand: {
    primary: 'var(--color-brand-primary)',
    primaryHover: 'var(--color-brand-primary-hover)',
    primaryActive: 'var(--color-brand-primary-active)',
    primaryTint: 'var(--color-brand-primary-tint)',
    primaryTintBorder: 'var(--color-brand-primary-tint-border)',
    secondary: 'var(--color-brand-secondary)',
    secondaryHover: 'var(--color-brand-secondary-hover)',
  },
  accent: {
    teal: 'var(--color-accent-teal)',
    tealTint: 'var(--color-accent-teal-tint)',
  },
  surface: {
    canvas: 'var(--color-bg-canvas)',
    portal: 'var(--color-bg-portal)',
    subtle: 'var(--color-bg-subtle)',
    default: 'var(--color-surface-default)',
    hover: 'var(--color-surface-hover)',
    dark: 'var(--color-surface-dark)',
  },
  text: {
    primary: 'var(--color-text-primary)',
    secondary: 'var(--color-text-secondary)',
    muted: 'var(--color-text-muted)',
    inverse: 'var(--color-text-inverse)',
    inverseMuted: 'var(--color-text-inverse-muted)',
  },
  border: {
    subtle: 'var(--color-border-subtle)',
    strong: 'var(--color-border-strong)',
    control: 'var(--color-border-control)',
  },
  disabled: {
    bg: 'var(--color-disabled-bg)',
    text: 'var(--color-disabled-text)',
    border: 'var(--color-disabled-border)',
  },
} as const;

export const STATUS_TONE_MAP: Record<
  StatusTone,
  { bg: string; text: string; border: string; solid?: string }
> = {
  success: {
    bg: 'var(--color-success-bg)',
    text: 'var(--color-success-text)',
    border: 'var(--color-success-border)',
    solid: 'var(--color-success-solid)',
  },
  warning: {
    bg: 'var(--color-warning-bg)',
    text: 'var(--color-warning-text)',
    border: 'var(--color-warning-border)',
    solid: 'var(--color-warning-solid)',
  },
  danger: {
    bg: 'var(--color-error-bg)',
    text: 'var(--color-error-text)',
    border: 'var(--color-error-border)',
    solid: 'var(--color-error-solid)',
  },
  info: {
    bg: 'var(--color-info-bg)',
    text: 'var(--color-info-text)',
    border: 'var(--color-info-border)',
    solid: 'var(--color-info-solid)',
  },
  neutral: {
    bg: 'var(--color-bg-subtle)',
    text: 'var(--color-text-secondary)',
    border: 'var(--color-border-strong)',
  },
} as const;

export const designTokens = {
  breakpoints: BREAKPOINT_VALUES,
  breakpointPx: BREAKPOINTS,
  viewportTiers: VIEWPORT_TIERS,
  controlHeights: CONTROL_HEIGHTS,
  tableRowHeights: TABLE_ROW_HEIGHTS,
  layout: LAYOUT_DIMENSIONS,
  icons: {
    strokeWidth: ICON_STROKE_WIDTH,
    sizes: ICON_SIZES,
  },
  zIndex: Z_INDEX,
  fonts: FONT_STACKS,
  colors: SEMANTIC_COLOR_VARS,
  statusToneMap: STATUS_TONE_MAP,
} as const;

