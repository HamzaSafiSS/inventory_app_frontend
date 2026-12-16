import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function isElementVisible(element: HTMLElement): boolean {
  if (element.hasAttribute('hidden') || element.getAttribute('aria-hidden') === 'true') {
    return false;
  }
  const style = window.getComputedStyle(element);
  return style.display !== 'none' && style.visibility !== 'hidden';
}

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return candidates.filter(isElementVisible);
}

let activeScrollLockCount = 0;
let previousBodyOverflow = '';
let previousBodyOverscrollBehavior = '';

/**
 * Reference-counted body scroll lock for stacked modals and drawers.
 */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) {
      return;
    }

    if (activeScrollLockCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      previousBodyOverscrollBehavior = document.body.style.overscrollBehavior;
      document.body.style.overflow = 'hidden';
      document.body.style.overscrollBehavior = 'contain';
    }
    activeScrollLockCount += 1;

    return () => {
      activeScrollLockCount = Math.max(0, activeScrollLockCount - 1);
      if (activeScrollLockCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
        document.body.style.overscrollBehavior = previousBodyOverscrollBehavior;
      }
    };
  }, [active]);
}

const inertElementCounts = new WeakMap<
  HTMLElement,
  { count: number; prevAriaHidden: string | null; hadInert: boolean }
>();

/**
 * Applies `inert` and `aria-hidden="true"` to background application roots
 * (preserving toast live regions and the active overlay container).
 */
export function useInertBackground(active: boolean, overlayElementRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!active) {
      return;
    }

    const targets: HTMLElement[] = [];
    const appRoot = document.getElementById('root');
    if (appRoot && (!overlayElementRef.current || !appRoot.contains(overlayElementRef.current))) {
      targets.push(appRoot);
    } else {
      Array.from(document.body.children).forEach((child) => {
        if (!(child instanceof HTMLElement)) return;
        if (child.hasAttribute('data-toast-region')) return;
        if (
          overlayElementRef.current &&
          (child === overlayElementRef.current || child.contains(overlayElementRef.current))
        ) {
          return;
        }
        targets.push(child);
      });
    }

    targets.forEach((el) => {
      const existing = inertElementCounts.get(el);
      if (existing) {
        existing.count += 1;
      } else {
        inertElementCounts.set(el, {
          count: 1,
          prevAriaHidden: el.getAttribute('aria-hidden'),
          hadInert: el.hasAttribute('inert'),
        });
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('inert', '');
      }
    });

    return () => {
      targets.forEach((el) => {
        const record = inertElementCounts.get(el);
        if (!record) return;
        record.count -= 1;
        if (record.count <= 0) {
          inertElementCounts.delete(el);
          if (record.prevAriaHidden === null) {
            el.removeAttribute('aria-hidden');
          } else {
            el.setAttribute('aria-hidden', record.prevAriaHidden);
          }
          if (!record.hadInert) {
            el.removeAttribute('inert');
          }
        }
      });
    };
  }, [active, overlayElementRef]);
}

export interface UseFocusTrapOptions {
  active: boolean;
  containerRef: RefObject<HTMLElement | null>;
  initialFocusRef?: RefObject<HTMLElement | null>;
  returnFocusTo?: RefObject<HTMLElement | null> | HTMLElement | null;
  onEscape?: () => void;
  escapeDisabled?: boolean;
}

/**
 * Enforces Solution 3 / Phase 3.3 F.1 keyboard accessibility:
 * - Captures trigger element prior to open
 * - Moves initial focus to `initialFocusRef`, first focusable, or container
 * - Traps Tab / Shift+Tab inside container
 * - Handles Escape dismissal unless `escapeDisabled`
 * - Restores focus on close with detached-trigger fallback to `<main>`
 */
export function useFocusTrap({
  active,
  containerRef,
  initialFocusRef,
  returnFocusTo,
  onEscape,
  escapeDisabled = false,
}: UseFocusTrapOptions) {
  const initialFocusRefHolder = useRef(initialFocusRef);
  const returnFocusToHolder = useRef(returnFocusTo);
  const onEscapeHolder = useRef(onEscape);
  const escapeDisabledHolder = useRef(escapeDisabled);

  useEffect(() => {
    initialFocusRefHolder.current = initialFocusRef;
    returnFocusToHolder.current = returnFocusTo;
    onEscapeHolder.current = onEscape;
    escapeDisabledHolder.current = escapeDisabled;
  });

  useEffect(() => {
    if (!active) {
      return;
    }

    const container = containerRef.current;
    if (!container) {
      return;
    }

    const explicitReturn = returnFocusToHolder.current;
    const capturedTrigger =
      (explicitReturn && 'current' in explicitReturn ? explicitReturn.current : explicitReturn) ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);

    const frameId = window.requestAnimationFrame(() => {
      const target =
        initialFocusRefHolder.current?.current ??
        getFocusableElements(container)[0] ??
        container;
      target.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (escapeDisabledHolder.current) {
          event.preventDefault();
          return;
        }
        if (onEscapeHolder.current) {
          event.stopPropagation();
          onEscapeHolder.current();
        }
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        event.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const activeElement = document.activeElement;

      if (event.shiftKey) {
        if (activeElement === first || !container.contains(activeElement)) {
          event.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (activeElement === last || !container.contains(activeElement)) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frameId);
      document.removeEventListener('keydown', handleKeyDown);

      window.requestAnimationFrame(() => {
        if (capturedTrigger && capturedTrigger.isConnected) {
          capturedTrigger.focus({ preventScroll: true });
          return;
        }

        const fallbackMain = document.querySelector<HTMLElement>('main');
        if (fallbackMain) {
          if (!fallbackMain.hasAttribute('tabindex')) {
            fallbackMain.setAttribute('tabindex', '-1');
          }
          fallbackMain.focus({ preventScroll: true });
        }
      });
    };
  }, [active, containerRef]);
}
