import type { CalendarRenderers } from '../calendar-types';
import { useResize } from './resize-context';

export interface ResizeOverlayProps {
  renderResizeIndicator: CalendarRenderers['renderResizeIndicator'];
}

/** Shows the resize indicator while an event is being resized. */
export function ResizeOverlay({ renderResizeIndicator }: ResizeOverlayProps) {
  const { interval, overlayRect, isValid } = useResize();

  if (!overlayRect || !interval) return null;

  return renderResizeIndicator({ isValid, rect: overlayRect, interval });
}
