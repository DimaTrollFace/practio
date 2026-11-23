import clsx from 'clsx';
import { useCalendar } from '../calendar-context';
import type { CalendarRenderers } from '../calendar-types';
import styles from './time-column.module.scss';

export interface TimeColumnProps {
  className?: string;
  renderInterval: CalendarRenderers['renderInterval'];
}

/** The sticky column of row labels at the inline start of the grid. */
export function TimeColumn({ className, renderInterval }: TimeColumnProps) {
  const { config } = useCalendar();
  const { intervals, intervalWidth, intervalHeight } = config;

  return (
    <div className={clsx(styles.root, className)}>
      {intervals.map((interval, index) => (
        <div
          key={interval.start.getTime()}
          style={{ width: intervalWidth, height: intervalHeight }}
        >
          {renderInterval({
            interval,
            isFirst: index === 0,
            isLast: index === intervals.length - 1,
          })}
        </div>
      ))}
    </div>
  );
}
