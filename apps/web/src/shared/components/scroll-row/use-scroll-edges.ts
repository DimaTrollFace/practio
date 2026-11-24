import { type RefObject, useEffect, useState } from 'react';

export type ScrollEdges = {
  overflow: boolean;
  canScrollStart: boolean;
  canScrollEnd: boolean;
};

const INITIAL: ScrollEdges = {
  overflow: false,
  canScrollStart: false,
  canScrollEnd: false,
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
        overflow: scrollWidth > clientWidth + TOLERANCE,
        canScrollStart: scrollLeft > TOLERANCE,
        canScrollEnd: scrollLeft + clientWidth < scrollWidth - TOLERANCE,
      };
      setEdges((prev) =>
        prev.overflow === next.overflow &&
        prev.canScrollStart === next.canScrollStart &&
        prev.canScrollEnd === next.canScrollEnd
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
