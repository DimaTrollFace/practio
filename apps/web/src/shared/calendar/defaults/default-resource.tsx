import type { CalendarRenderResourceProps } from '../calendar-types';

/** The resource's title. */
export function DefaultResource({ resource }: CalendarRenderResourceProps) {
  return <div>{resource.title}</div>;
}
