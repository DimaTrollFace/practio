import clsx from 'clsx';
import type { ComponentProps } from 'react';
import type { CalendarRenderCellProps } from '@/shared/components/calendar';
import type { Appointment } from '../../../../types/appointment';
import type { CalendarColumnData } from '../../../../utils/calendar-mapping';
import { useAppointmentsCalendar } from '../../context/appointments-calendar-context';
import styles from './base-cell.module.scss';

// The div's own `resource` (an RDFa attribute) gives way to the column.
export type BaseCellProps = Omit<ComponentProps<'div'>, 'resource'> &
  Pick<
    CalendarRenderCellProps<Appointment, CalendarColumnData>,
    'resource' | 'interval' | 'isLast'
  >;

/**
 * The frame every grid cell shares: the lines, the off-hours stripes and
 * today's tint. Rows between full hours get a lighter line, and the last
 * column of a day a stronger one.
 */
export function BaseCell({
  resource,
  interval,
  isLast,
  className,
  ...rest
}: BaseCellProps) {
  const { today, dayEndIds } = useAppointmentsCalendar();
  const isFullHour = interval.start % 60 === 0;
  const isDayEnd = dayEndIds.has(resource.id);
  const isToday = resource.data.date === today;

  return (
    <div
      {...rest}
      className={clsx(
        styles.root,
        !isFullHour && styles.minor,
        isDayEnd && styles.dayEnd,
        isToday && styles.today,
        isLast && styles.last,
        className,
      )}
    />
  );
}
