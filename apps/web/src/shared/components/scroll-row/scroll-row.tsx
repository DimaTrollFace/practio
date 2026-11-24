import { TabScrollButton } from '@mui/material';
import clsx from 'clsx';
import { type ComponentProps, useCallback, useRef } from 'react';
import styles from './scroll-row.module.scss';
import { useScrollEdges } from './use-scroll-edges';

/** Any `div` props; they go to the root element. */
export type ScrollRowProps = ComponentProps<'div'> & {
  /** Where the children sit while they fit; overflowing content always starts at the start. */
  align?: 'start' | 'center' | 'end';
};

/**
 * A horizontal row of any children that scrolls when they don't fit, with
 * arrow buttons like MUI's scrollable Tabs: the arrows appear only while the
 * content overflows, each hides at its own edge, and a click scrolls by one
 * visible width.
 */
export function ScrollRow({
  align = 'start',
  children,
  className,
  ...rest
}: ScrollRowProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const { isOverflowing, isScrollableToStart, isScrollableToEnd } =
    useScrollEdges(viewportRef, contentRef);

  const scrollByPage = useCallback((sign: 1 | -1) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    viewport.scrollBy({
      left: sign * viewport.clientWidth,
      behavior: 'smooth',
    });
  }, []);
  const scrollStart = useCallback(() => scrollByPage(-1), [scrollByPage]);
  const scrollEnd = useCallback(() => scrollByPage(1), [scrollByPage]);

  return (
    <div {...rest} className={clsx(styles.root, className)}>
      {isOverflowing ? (
        <TabScrollButton
          className={styles.button}
          orientation="horizontal"
          direction="left"
          disabled={!isScrollableToStart}
          onClick={scrollStart}
          // Keyboard users tab through the children; the browser scrolls a
          // focused child into view on its own.
          tabIndex={-1}
          aria-hidden
          // TabScrollButton shows disabled only through a class.
          data-disabled={!isScrollableToStart || undefined}
          data-testid="scroll-row-start"
        />
      ) : null}
      <div
        ref={viewportRef}
        className={styles.viewport}
        data-testid="scroll-row-viewport"
      >
        <div
          ref={contentRef}
          className={clsx(styles.content, styles[`align-${align}`])}
        >
          {children}
        </div>
      </div>
      {isOverflowing ? (
        <TabScrollButton
          className={styles.button}
          orientation="horizontal"
          direction="right"
          disabled={!isScrollableToEnd}
          onClick={scrollEnd}
          tabIndex={-1}
          aria-hidden
          data-disabled={!isScrollableToEnd || undefined}
          data-testid="scroll-row-end"
        />
      ) : null}
    </div>
  );
}
