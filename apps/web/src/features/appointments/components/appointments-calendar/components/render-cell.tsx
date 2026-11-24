import type { CalendarRenderCellProps } from '@/shared/components/calendar';
import type { Appointment } from '../../../types/appointment';
import type { CalendarColumnData } from '../../../utils/calendar-mapping';
import { CellAvailable } from './cell-available';
import { CellDisabled } from './cell-disabled';
import { CellEmpty } from './cell-empty';

/** A taken cell is plain, a free working one can be booked, the rest are shaded. */
export const renderCell = (
  props: CalendarRenderCellProps<Appointment, CalendarColumnData>,
) => {
  if (props.events.length > 0) return <CellEmpty {...props} />;
  if (props.isAvailable) return <CellAvailable {...props} />;

  return <CellDisabled {...props} />;
};
