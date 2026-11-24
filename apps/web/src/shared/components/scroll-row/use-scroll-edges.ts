import { type RefObject, useEffect, useState } from 'react';

export type ScrollEdges = {
  isOverflowing: boolean;
  isScrollableToStart: boolean;
  isScrollableToEnd: boolean;
};

const INITIAL: ScrollEdges = {
  isOverflowing: false,
  isScrollableToStart: false,
  isScrollableToEnd: false,
};

// Sub-pixel widths can leave a 1px remainder at either edge.
const TOLERANCE = 1;

/**
 * Tracks whether the viewport's content overflows it and which way it can
 * still scroll. Re-measures on scroll and whenever the viewport or its
 * content changes size.
 */
export function useScrollEdges(
  viewportRef: RefObject<HTMLElement | null>,
  contentRef: RefObject<HTMLElement | null>,
): ScrollEdges {
  const [edges, setEdges] = useState(INITIAL);

  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport) return;

    const update = () => {
      const { scrollLeft, scrollWidth, clientWidth } = viewport;
      const next: ScrollEdges = {
        isOverflowing: scrollWidth > clientWidth + TOLERANCE,
        isScrollableToStart: scrollLeft > TOLERANCE,
        isScrollableToEnd: scrollLeft + clientWidth < scrollWidth - TOLERANCE,
      };
      setEdges((prev) =>
        prev.isOverflowing === next.isOverflowing &&
        prev.isScrollableToStart === next.isScrollableToStart &&
        prev.isScrollableToEnd === next.isScrollableToEnd
          ? prev
          : next,
      );
    };

    update();
    viewport.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    if (content) {
      observer.observe(content);
    }

    return () => {
      viewport.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [viewportRef, contentRef]);

  return edges;
}
