import { createContext, useContext, type PropsWithChildren } from 'react';
import { createPortal } from 'react-dom';

/** The footer node of the nearest `InnerPage`; null until it mounts. */
export const InnerPageFooterContext = createContext<HTMLElement | null>(null);

/**
 * Renders its children into the footer of the nearest `InnerPage`, so a
 * component deep inside the page (a form in a tab) can place its actions
 * at the bottom of the page. Renders nothing outside an `InnerPage`.
 */
export function InnerPageFooter({ children }: PropsWithChildren) {
  const footer = useContext(InnerPageFooterContext);

  return footer ? createPortal(children, footer) : null;
}
