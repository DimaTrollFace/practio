import { useDndContext } from '@dnd-kit/core';
import type { CalendarDragSource, CalendarInterval } from './calendar-types';

/** The event being dragged in the surrounding `Calendar`, or undefined. */
export function useCalendarDragSource<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>(): CalendarDragSource<E, R, W> | undefined {
  const { active } = useDndContext();

  return active?.data.current as CalendarDragSource<E, R, W> | undefined;
}
