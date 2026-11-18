import { Paper } from '@mui/material';
import { useState, type ReactNode } from 'react';
import { HeaderSlotContent } from '../header-slot';
import { NativeScroll } from '../native-scroll';
import { InnerPageFooterContext } from './inner-page-footer';
import styles from './inner-page.module.scss';

export interface InnerPageProps {
  /** Rendered into the layout header. */
  header?: ReactNode;
  /** Pinned above the scrolling body, e.g. tabs. */
  top?: ReactNode;
  children: ReactNode;
}

// The frame of a page that opens from a list (an employee, a patient):
// a full-height card with an optional pinned top, a scrolling body, and a
// footer that `InnerPageFooter` fills from anywhere inside.
export function InnerPage({ header, top, children }: InnerPageProps) {
  // State, not a ref: the footer portals must re-render once the node exists.
  const [footer, setFooter] = useState<HTMLDivElement | null>(null);

  return (
    <>
      {header ? <HeaderSlotContent>{header}</HeaderSlotContent> : null}
      <div className={styles.root}>
        <Paper className={styles.card}>
          {top ? <div className={styles.top}>{top}</div> : null}
          {/* Flex sizes the scroll area; NativeScroll's own height: 100% would overflow the card. */}
          <NativeScroll sx={{ flex: 1, minHeight: 0, height: 'auto' }}>
            <div className={styles.body}>
              <InnerPageFooterContext.Provider value={footer}>
                {children}
              </InnerPageFooterContext.Provider>
            </div>
          </NativeScroll>
          <div
            ref={setFooter}
            className={styles.footer}
            data-testid="inner-page-footer"
          />
        </Paper>
      </div>
    </>
  );
}
