import { memo } from 'react';
import type {
  CalendarRenderEventProps,
  CalendarRenderers,
} from '../calendar-types';

export interface EventItemContentProps<E = unknown>
  extends CalendarRenderEventProps<E> {
  renderEvent: CalendarRenderers<E>['renderEvent'];
}

/**
 * The rendered body of an event. Memoized so it skips the re-renders that
 * dnd-kit's context forces on the draggable shell while dragging.
 */
function EventItemContentInner<E = unknown>({
  renderEvent,
  event,
  rect,
  isResizable,
  isDraggable,
  isDragging,
}: EventItemContentProps<E>) {
  return renderEvent({ event, rect, isResizable, isDraggable, isDragging });
}

export const EventItemContent = memo(
  EventItemContentInner,
) as typeof EventItemContentInner;
