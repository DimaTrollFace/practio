import type { CalendarRenderCellProps } from '@/shared/components/calendar';
import type { Appointment } from '../../../../types/appointment';
import type { CalendarColumnData } from '../../../../utils/calendar-mapping';
import { BaseCell } from '../base-cell';
import styles from './cell-empty.module.scss';

export type CellEmptyProps = CalendarRenderCellProps<
  Appointment,
  CalendarColumnData
>;

/** A cell an appointment covers: plain white under the card. */
export function CellEmpty({ resource, interval, isLast }: CellEmptyProps) {
  return (
    <BaseCell
      resource={resource}
      interval={interval}
      isLast={isLast}
      className={styles.root}
    />
  );
}
