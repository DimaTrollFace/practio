import type { Dayjs } from '@practio/dates';
import { PickerDay, type PickerDayProps } from '@mui/x-date-pickers/PickerDay';
import clsx from 'clsx';
import { useWeekPickerContext } from './week-picker-context';
import styles from './week-picker-day.module.scss';

const checkIsSameWeek = (day: Dayjs, other: Dayjs | null) => {
  if (other === null) return false;

  return day.startOf('week').isSame(other.startOf('week'), 'day');
};

/** A calendar day that highlights its whole week: the chosen one and the hovered one. */
export function WeekPickerDay({ day, className, ...rest }: PickerDayProps) {
  const { weekStart, hoveredDay, onHoverDay } = useWeekPickerContext();
  const date: Dayjs = day;
  const isChosen = checkIsSameWeek(date, weekStart);
  const isHovered = !isChosen && checkIsSameWeek(date, hoveredDay);
  const isInWeek = isChosen || isHovered;
  const weekday = date.diff(date.startOf('week'), 'day');
  const isFirstOfWeek = isInWeek && weekday === 0;
  const isLastOfWeek = isInWeek && weekday === 6;

  return (
    <PickerDay
      {...rest}
      day={day}
      // The week's band shows the selection; a lone selected circle would
      // stand out of it. `selected` still reaches assistive tech.
      isVisuallySelected={false}
      className={clsx(
        styles.root,
        isChosen && styles.chosen,
        isHovered && styles.hovered,
        isFirstOfWeek && styles.first,
        isLastOfWeek && styles.last,
        className,
      )}
      onPointerEnter={() => onHoverDay(date)}
      onPointerLeave={() => onHoverDay(null)}
    />
  );
}
