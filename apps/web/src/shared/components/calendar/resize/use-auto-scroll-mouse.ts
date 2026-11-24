import { interpolate } from '@practio/utils';
import { useEffect, useEffectEvent, useRef } from 'react';

const DEFAULT_MAX_SPEED = 25;
const DEFAULT_MIN_SPEED = 5;
const DEFAULT_THRESHOLD = 100;

type MousePosition = {
  x: number;
  y: number;
};

type Edges = {
  top: number;
  bottom: number;
  left: number;
  right: number;
};

export interface UseAutoScrollMouseParams {
  isActive: boolean;
  element: HTMLElement | null;
  /** Pixels per frame at the edge and beyond it. */
  maxSpeed?: number;
  /** Pixels per frame at `DEFAULT_THRESHOLD` from the edge. */
  minSpeed?: number;
  isXScrollEnabled?: boolean;
  isYScrollEnabled?: boolean;
}

/** The page's own scroller: `<html>` in standards mode, not `<body>`. */
const getPageScroller = (): HTMLElement =>
  (document.scrollingElement as HTMLElement | null) ?? document.documentElement;

/** The closest ancestor (or the element itself) that scrolls, else the page. */
function findScrollableParent(element: HTMLElement | null): HTMLElement {
  if (!element) return getPageScroller();

  const { overflow, overflowY } = window.getComputedStyle(element);
  const isScrollable =
    overflow === 'auto' ||
    overflow === 'scroll' ||
    overflowY === 'auto' ||
    overflowY === 'scroll';

  if (isScrollable && element.scrollHeight > element.clientHeight) {
    return element;
  }

  return findScrollableParent(element.parentElement);
}

/** The visible box of a scroller; the page's is the viewport, not the whole document. */
const getEdges = (container: HTMLElement): Edges =>
  container === getPageScroller()
    ? {
        top: 0,
        left: 0,
        bottom: window.innerHeight,
        right: window.innerWidth,
      }
    : container.getBoundingClientRect();

/** Distance from the edge inside the box; 0 once the pointer is past it. */
const getEdgeDistance = (value: number) => (value > 0 ? 0 : Math.abs(value));

const checkIsNearEdge = (distance: number) => distance < DEFAULT_THRESHOLD;

const getMouseRelativeToEdges = (mouse: MousePosition, edges: Edges) => ({
  fromTop: edges.top - mouse.y,
  fromBottom: mouse.y - edges.bottom,
  fromLeft: edges.left - mouse.x,
  fromRight: mouse.x - edges.right,
});

interface ScrollOptions {
  container: HTMLElement;
  axis: 'x' | 'y';
  sign: -1 | 1;
  distance: number;
  minSpeed: number;
  maxSpeed: number;
}

const scroll = ({
  container,
  axis,
  sign,
  distance,
  minSpeed,
  maxSpeed,
}: ScrollOptions) => {
  const speed = interpolate({
    x: distance,
    x0: 0,
    x1: DEFAULT_THRESHOLD,
    y0: maxSpeed,
    y1: minSpeed,
  });
  const delta = speed * sign;

  if (axis === 'x') {
    const max = container.scrollWidth - container.clientWidth;
    const target = container.scrollLeft + delta;
    container.scrollLeft = Math.max(0, Math.min(max, target));
    return;
  }

  const max = container.scrollHeight - container.clientHeight;
  const target = container.scrollTop + delta;
  container.scrollTop = Math.max(0, Math.min(max, target));
};

/**
 * Auto-scrolls the closest scrollable container of `element` while `isActive`:
 * when the pointer is near an edge of the container it scrolls that way,
 * faster the closer it is (between `minSpeed` and `maxSpeed`), and at
 * `maxSpeed` once the pointer is past the edge.
 */
export function useAutoScrollMouse({
  isActive,
  element,
  maxSpeed = DEFAULT_MAX_SPEED,
  minSpeed = DEFAULT_MIN_SPEED,
  isXScrollEnabled = true,
  isYScrollEnabled = true,
}: UseAutoScrollMouseParams): void {
  const scrollableParentRef = useRef<HTMLElement | null>(null);
  const mouseRef = useRef<MousePosition | null>(null);

  // Resolve and cache the scrollable parent when the element or isActive changes.
  useEffect(() => {
    scrollableParentRef.current = element
      ? findScrollableParent(element)
      : null;
  }, [element, isActive]);

  const tick = useEffectEvent(() => {
    const container = scrollableParentRef.current;
    if (!container || !mouseRef.current) return;

    const mouse = getMouseRelativeToEdges(
      mouseRef.current,
      getEdges(container),
    );
    const topDistance = getEdgeDistance(mouse.fromTop);
    const bottomDistance = getEdgeDistance(mouse.fromBottom);
    const leftDistance = getEdgeDistance(mouse.fromLeft);
    const rightDistance = getEdgeDistance(mouse.fromRight);

    const options = { container, minSpeed, maxSpeed };

    if (isXScrollEnabled) {
      if (checkIsNearEdge(leftDistance)) {
        scroll({ ...options, axis: 'x', sign: -1, distance: leftDistance });
      }
      if (checkIsNearEdge(rightDistance)) {
        scroll({ ...options, axis: 'x', sign: 1, distance: rightDistance });
      }
    }

    if (isYScrollEnabled) {
      if (checkIsNearEdge(topDistance)) {
        scroll({ ...options, axis: 'y', sign: -1, distance: topDistance });
      }
      if (checkIsNearEdge(bottomDistance)) {
        scroll({ ...options, axis: 'y', sign: 1, distance: bottomDistance });
      }
    }
  });

  useEffect(() => {
    if (!isActive) return;

    const handleMove = (e: PointerEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    document.addEventListener('pointermove', handleMove);

    let frameId = requestAnimationFrame(function loop() {
      tick();
      frameId = requestAnimationFrame(loop);
    });

    return () => {
      document.removeEventListener('pointermove', handleMove);
      cancelAnimationFrame(frameId);
      mouseRef.current = null;
    };
    // Effect events are not dependencies; react-hooks 5 doesn't know useEffectEvent yet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);
}
