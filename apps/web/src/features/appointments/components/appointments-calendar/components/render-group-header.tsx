import type { CalendarRenderGroupHeaderProps } from '@/shared/components/calendar';
import type { CalendarColumnData } from '../../../utils/calendar-mapping';
import { DayHeader } from './day-header';

/** The columns are grouped by day; the group's name is its `YYYY-MM-DD`. */
export const renderGroupHeader = ({
  group,
}: CalendarRenderGroupHeaderProps<CalendarColumnData>) => (
  <DayHeader date={group} />
);
