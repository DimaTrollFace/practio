import clsx from 'clsx';
import type { CalendarRenderResourceProps } from '@/shared/components/calendar';
import { TemplateUser } from '@/shared/components/templates';
import type { CalendarColumnData } from '../../../../utils/calendar-mapping';
import { useAppointmentsCalendar } from '../../context/appointments-calendar-context';
import styles from './resource.module.scss';

/** The employee over their column, as lists show people: avatar and name. A long name is cut and shown on hover. Tinted on today. */
export function Resource({
  resource,
}: CalendarRenderResourceProps<CalendarColumnData>) {
  const { today } = useAppointmentsCalendar();
  const isToday = resource.data.date === today;

  return (
    <TemplateUser
      name={resource.title}
      title={resource.title}
      className={clsx(styles.root, isToday && styles.today)}
      data-testid="calendar-employee"
    />
  );
}
