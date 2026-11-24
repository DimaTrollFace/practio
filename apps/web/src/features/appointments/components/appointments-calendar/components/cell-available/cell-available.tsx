import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { ButtonBase } from '@mui/material';
import { formatTime } from '@practio/dates';
import { useTranslate } from '@/shared/i18n';
import {
  type CalendarRenderCellProps,
  useCalendarDragSource,
  useCalendarIsResizing,
} from '@/shared/components/calendar';
import type { Appointment } from '../../../../types/appointment';
import type { CalendarColumnData } from '../../../../utils/calendar-mapping';
import { useAppointmentsCalendar } from '../../context/appointments-calendar-context';
import { BaseCell } from '../base-cell';
import styles from './cell-available.module.scss';

export type CellAvailableProps = CalendarRenderCellProps<
  Appointment,
  CalendarColumnData
>;

/**
 * A free working cell: white, with a "+" on hover that books it. No "+"
 * without write access or while an appointment is dragged or resized.
 */
export function CellAvailable({
  resource,
  interval,
  isLast,
}: CellAvailableProps) {
  const { t } = useTranslate();
  const { isWriteAllowed, createAppointment } = useAppointmentsCalendar();
  const dragSource = useCalendarDragSource();
  const isDragging = dragSource !== undefined;
  const isResizing = useCalendarIsResizing();
  const isCreateAllowed = isWriteAllowed && !isDragging && !isResizing;
  const startTime = formatTime(interval.start);
  const label = t('calendar-cell-create', {
    employee: resource.title,
    time: startTime,
  });

  return (
    <BaseCell
      resource={resource}
      interval={interval}
      isLast={isLast}
      className={styles.root}
    >
      {isCreateAllowed && (
        <ButtonBase
          className={styles.create}
          aria-label={label}
          onClick={() =>
            createAppointment({
              employeeId: resource.data.employee.id,
              date: resource.data.date,
              startTime,
              endTime: formatTime(interval.end),
            })
          }
          data-testid="calendar-cell-create"
        >
          <AddRoundedIcon />
        </ButtonBase>
      )}
    </BaseCell>
  );
}
