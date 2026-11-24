import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useAutoScrollMouse,
  type UseAutoScrollMouseParams,
} from './use-auto-scroll-mouse';

// jsdom has no layout or animation frames: the spec runs frames by hand and
// gives the containers their sizes, scroll positions and edges itself.
// With the defaults a frame scrolls 25px at the edge or past it, down to 5px
// at 100px inside it: 25 - 0.2px per pixel from the edge.

let frames = new Map<number, FrameRequestCallback>();
let nextFrameId = 1;

function runFrames(count = 1) {
  for (let i = 0; i < count; i++) {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach((callback) => callback(0));
  }
}

function movePointer(x: number, y: number) {
  document.dispatchEvent(
    new MouseEvent('pointermove', { clientX: x, clientY: y }),
  );
}

interface ScrollerOptions {
  scrollWidth: number;
  scrollHeight: number;
  clientWidth: number;
  clientHeight: number;
  scrollTop?: number;
  scrollLeft?: number;
}

/** Gives an element scroll sizes and a scroll position that can be set and read back. */
function makeScroller(element: HTMLElement, options: ScrollerOptions) {
  const position = {
    scrollTop: options.scrollTop ?? 0,
    scrollLeft: options.scrollLeft ?? 0,
  };
  for (const key of [
    'scrollWidth',
    'scrollHeight',
    'clientWidth',
    'clientHeight',
  ] as const) {
    Object.defineProperty(element, key, {
      configurable: true,
      value: options[key],
    });
  }
  for (const key of ['scrollTop', 'scrollLeft'] as const) {
    Object.defineProperty(element, key, {
      configurable: true,
      get: () => position[key],
      set: (value: number) => {
        position[key] = value;
      },
    });
  }
}

/** A 600×400 scrollable box at the viewport's top left with 1200×1000 content, and an element inside it. */
function renderInContainer(
  params: Partial<UseAutoScrollMouseParams> = {},
  position: { scrollTop?: number; scrollLeft?: number } = {},
) {
  const container = document.createElement('div');
  container.style.overflow = 'auto';
  makeScroller(container, {
    scrollWidth: 1200,
    scrollHeight: 1000,
    clientWidth: 600,
    clientHeight: 400,
    ...position,
  });
  container.getBoundingClientRect = () =>
    ({ top: 0, left: 0, bottom: 400, right: 600 }) as DOMRect;

  const element = document.createElement('div');
  container.append(element);
  document.body.append(container);

  const hook = renderHook(
    (props: UseAutoScrollMouseParams) => useAutoScrollMouse(props),
    { initialProps: { isActive: true, element, ...params } },
  );

  return { container, element, ...hook };
}

beforeEach(() => {
  frames = new Map();
  nextFrameId = 1;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    const id = nextFrameId++;
    frames.set(id, callback);

    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frames.delete(id);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe('useAutoScrollMouse', () => {
  it('scrolls at full speed every frame while the pointer is past an edge', () => {
    const { container } = renderInContainer();

    movePointer(300, 450);
    runFrames();
    expect(container.scrollTop).toBe(25);

    runFrames(2);
    expect(container.scrollTop).toBe(75);
  });

  it('scrolls slower the further inside the edge the pointer is', () => {
    const { container } = renderInContainer({}, { scrollTop: 100 });

    // 50px above the bottom edge: 25 - 0.2 × 50.
    movePointer(300, 350);
    runFrames();
    expect(container.scrollTop).toBe(115);

    // 20px below the top edge: 25 - 0.2 × 20, upwards.
    movePointer(300, 20);
    runFrames();
    expect(container.scrollTop).toBe(94);
  });

  it('does not scroll while the pointer is away from the edges', () => {
    const { container } = renderInContainer({}, { scrollTop: 100 });

    movePointer(300, 200);
    runFrames(3);

    expect(container.scrollTop).toBe(100);
    expect(container.scrollLeft).toBe(0);
  });

  it('does not scroll before the pointer moves', () => {
    const { container } = renderInContainer({}, { scrollTop: 100 });

    runFrames(3);

    expect(container.scrollTop).toBe(100);
  });

  it('stops at the start and the end of the content', () => {
    const { container } = renderInContainer({}, { scrollTop: 590 });

    movePointer(300, 450);
    runFrames(2);
    // 1000 content - 400 visible.
    expect(container.scrollTop).toBe(600);

    container.scrollTop = 10;
    movePointer(300, -50);
    runFrames(2);
    expect(container.scrollTop).toBe(0);
  });

  it('scrolls horizontally near the left and right edges', () => {
    const { container } = renderInContainer({}, { scrollLeft: 100 });

    movePointer(650, 200);
    runFrames();
    expect(container.scrollLeft).toBe(125);

    movePointer(-10, 200);
    runFrames();
    expect(container.scrollLeft).toBe(100);
  });

  it('scrolls only along the enabled axes', () => {
    const { container } = renderInContainer({
      isXScrollEnabled: false,
      isYScrollEnabled: true,
    });

    // Past the bottom right corner.
    movePointer(650, 450);
    runFrames();

    expect(container.scrollTop).toBe(25);
    expect(container.scrollLeft).toBe(0);
  });

  it('uses the given speeds', () => {
    const { container } = renderInContainer({ maxSpeed: 40, minSpeed: 0 });

    // 50px above the bottom edge: halfway from 40 to 0.
    movePointer(300, 350);
    runFrames();

    expect(container.scrollTop).toBe(20);
  });

  it('does nothing while inactive', () => {
    const { container } = renderInContainer({ isActive: false });

    movePointer(300, 450);
    runFrames(3);

    expect(frames.size).toBe(0);
    expect(container.scrollTop).toBe(0);
  });

  it('stops when deactivated and waits for a new pointer move when reactivated', () => {
    const { container, element, rerender } = renderInContainer();

    movePointer(300, 450);
    runFrames();
    expect(container.scrollTop).toBe(25);

    rerender({ isActive: false, element });
    expect(frames.size).toBe(0);

    rerender({ isActive: true, element });
    runFrames(2);
    expect(container.scrollTop).toBe(25);

    movePointer(300, 450);
    runFrames();
    expect(container.scrollTop).toBe(50);
  });

  it('does nothing without an element', () => {
    renderHook(() => useAutoScrollMouse({ isActive: true, element: null }));

    movePointer(300, 10_000);
    runFrames(3);

    expect(document.documentElement.scrollTop).toBe(0);
  });

  it('scrolls the page against the viewport when no ancestor scrolls', () => {
    const page = document.scrollingElement ?? document.documentElement;
    makeScroller(page as HTMLElement, {
      scrollWidth: window.innerWidth,
      scrollHeight: window.innerHeight * 3,
      clientWidth: window.innerWidth,
      clientHeight: window.innerHeight,
    });
    const element = document.createElement('div');
    document.body.append(element);

    try {
      renderHook(() => useAutoScrollMouse({ isActive: true, element }));

      movePointer(100, window.innerHeight + 5);
      runFrames();

      expect(page.scrollTop).toBe(25);
    } finally {
      for (const key of [
        'scrollWidth',
        'scrollHeight',
        'clientWidth',
        'clientHeight',
        'scrollTop',
        'scrollLeft',
      ]) {
        delete (page as unknown as Record<string, unknown>)[key];
      }
    }
  });
});
