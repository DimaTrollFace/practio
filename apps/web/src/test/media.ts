import { vi } from 'vitest';

/**
 * Stubs `matchMedia` so MUI's `useMediaQuery(theme.breakpoints.down(...))`
 * answers as on a phone (`'mobile'`) or a wide screen (`'desktop'`). `down`
 * queries are the `max-width` ones; nothing else matches.
 * Undo with `vi.unstubAllGlobals()` or by stubbing again.
 */
export function setScreen(screen: 'mobile' | 'desktop') {
  const isMobile = screen === 'mobile';
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: isMobile && query.includes('max-width'),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

/**
 * jsdom has no layout, so `ResizeObserver` is missing; components that
 * measure themselves (e.g. ScrollRow) get one that never reports.
 */
export function stubResizeObserver() {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
}
