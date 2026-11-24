import clsx from 'clsx';
import type { CalendarRenderCellProps } from '@/shared/components/calendar';
import type { Appointment } from '../../types/appointment';
import type { CalendarColumnData } from '../../utils/calendar-mapping';
import styles from './appointment-cell.module.scss';

export type AppointmentCellProps = CalendarRenderCellProps<
  Appointment,
  CalendarColumnData
> & {
  /** Set when a click on a working cell creates an appointment there. */
  onCreate?: (
    props: CalendarRenderCellProps<Appointment, CalendarColumnData>,
  ) => void;
};

/** A grid cell: shaded outside working hours; a free working cell can be clicked to book it. */
export function AppointmentCell({ onCreate, ...props }: AppointmentCellProps) {
  const { isAvailable } = props;
  const canCreate = isAvailable && onCreate !== undefined;

  return (
    <div
      className={clsx(
        styles.root,
        isAvailable && styles.available,
        canCreate && styles.creatable,
      )}
      onClick={canCreate ? () => onCreate(props) : undefined}
      data-testid={canCreate ? 'calendar-cell-create' : undefined}
    />
  );
}
