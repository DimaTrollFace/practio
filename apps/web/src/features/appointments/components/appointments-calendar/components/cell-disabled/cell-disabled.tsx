import type { CalendarRenderCellProps } from '@/shared/components/calendar';
import type { Appointment } from '../../../../types/appointment';
import type { CalendarColumnData } from '../../../../utils/calendar-mapping';
import { BaseCell } from '../base-cell';

export type CellDisabledProps = CalendarRenderCellProps<
  Appointment,
  CalendarColumnData
>;

/** A cell outside working hours, or one that has passed: striped, nothing to do. */
export function CellDisabled({
  resource,
  interval,
  isLast,
}: CellDisabledProps) {
  return <BaseCell resource={resource} interval={interval} isLast={isLast} />;
}
