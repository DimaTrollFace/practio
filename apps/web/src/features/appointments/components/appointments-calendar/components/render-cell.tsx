import type { CalendarRenderCellProps } from '@/shared/components/calendar';
import type { Appointment } from '../../../types/appointment';
import type { CalendarColumnData } from '../../../utils/calendar-mapping';
import { CellAvailable } from './cell-available';
import { CellDisabled } from './cell-disabled';
import { CellEmpty } from './cell-empty';

/**
 * A cell taken by an appointment is plain, a free working one can be booked,
 * the rest are shaded. A cancelled or no-show appointment leaves its cell free.
 */
export const renderCell = (
  props: CalendarRenderCellProps<Appointment, CalendarColumnData>,
) => {
  const isTaken = props.events.some((event) => !event.isTimeFree);

  if (isTaken) return <CellEmpty {...props} />;
  if (props.isAvailable) return <CellAvailable {...props} />;

  return <CellDisabled {...props} />;
};
