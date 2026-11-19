import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScrollRow } from './scroll-row';

// jsdom has no layout: the test sets the viewport's sizes by hand and fires
// the ResizeObserver callback itself.
let resize: () => void = () => undefined;

class ResizeObserverStub {
  constructor(callback: () => void) {
    resize = callback;
  }
  observe = vi.fn();
  disconnect = vi.fn();
}

type Layout = {
  scrollWidth: number;
  clientWidth: number;
  scrollLeft?: number;
};

function getViewport() {
  const viewport = screen.getByTestId('child').parentElement?.parentElement;
  if (!viewport) throw new Error('viewport not found');
  return viewport;
}

function setLayout({ scrollWidth, clientWidth, scrollLeft = 0 }: Layout) {
  const viewport = getViewport();
  Object.defineProperty(viewport, 'scrollWidth', {
    configurable: true,
    value: scrollWidth,
  });
  Object.defineProperty(viewport, 'clientWidth', {
    configurable: true,
    value: clientWidth,
  });
  viewport.scrollLeft = scrollLeft;
  return viewport;
}

function renderRow() {
  render(
    <ScrollRow>
      <span data-testid="child">Item</span>
    </ScrollRow>,
  );
}

describe('ScrollRow', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders its children', () => {
    renderRow();

    expect(screen.getByTestId('child')).toBeTruthy();
  });

  it('shows no arrows when the content fits', () => {
    renderRow();
    setLayout({ scrollWidth: 100, clientWidth: 100 });
    act(() => resize());

    expect(screen.queryByTestId('scroll-row-start')).toBeNull();
    expect(screen.queryByTestId('scroll-row-end')).toBeNull();
  });

  it('shows arrows when the content overflows, disabling the start one at the start', () => {
    renderRow();
    setLayout({ scrollWidth: 300, clientWidth: 100 });
    act(() => resize());

    expect(
      screen.getByTestId('scroll-row-start').classList.contains('Mui-disabled'),
    ).toBe(true);
    expect(
      screen.getByTestId('scroll-row-end').classList.contains('Mui-disabled'),
    ).toBe(false);
  });

  it('disables the end arrow once scrolled to the end', () => {
    renderRow();
    setLayout({ scrollWidth: 300, clientWidth: 100 });
    act(() => resize());

    const viewport = setLayout({
      scrollWidth: 300,
      clientWidth: 100,
      scrollLeft: 200,
    });
    fireEvent.scroll(viewport);

    expect(
      screen.getByTestId('scroll-row-start').classList.contains('Mui-disabled'),
    ).toBe(false);
    expect(
      screen.getByTestId('scroll-row-end').classList.contains('Mui-disabled'),
    ).toBe(true);
  });

  it('scrolls by one visible width when an arrow is clicked', () => {
    renderRow();
    const viewport = setLayout({ scrollWidth: 300, clientWidth: 100 });
    const scrollBy = vi.fn();
    viewport.scrollBy = scrollBy;
    act(() => resize());

    fireEvent.click(screen.getByTestId('scroll-row-end'));

    expect(scrollBy).toHaveBeenCalledWith({ left: 100, behavior: 'smooth' });
  });
});
