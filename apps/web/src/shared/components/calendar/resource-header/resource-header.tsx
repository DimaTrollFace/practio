import clsx from 'clsx';
import { type ReactNode, useEffect, useRef } from 'react';
import { useCalendar } from '../calendar-context';
import type {
  CalendarClasses,
  CalendarInterval,
  CalendarRenderers,
  CalendarRenderGroupHeaderProps,
  CalendarResource,
} from '../calendar-types';
import { useCellSize } from '../cell-size-context';
import { calculateColumnWidth } from '../geometry';
import styles from './resource-header.module.scss';

export interface ResourceHeaderProps<
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  /** Resources by group, in display order. */
  groups: [string, CalendarResource<R, W>[]][];
  columnCount: number;
  renderResource: CalendarRenderers<unknown, R, W>['renderResource'];
  renderGroupHeader?: (
    props: CalendarRenderGroupHeaderProps<R, W>,
  ) => ReactNode;
  classes?: Partial<Pick<CalendarClasses, 'group' | 'resource'>>;
}

/**
 * The sticky row of resource titles, grouped. It also measures the calendar's
 * width and shares the column width the rest of the grid lays out with.
 */
export function ResourceHeader<
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>({
  groups,
  columnCount,
  renderResource,
  renderGroupHeader,
  classes,
}: ResourceHeaderProps<R, W>) {
  const ref = useRef<HTMLDivElement>(null);
  const { config } = useCalendar();
  const { intervalWidth } = config;
  const { cellWidth, setCellWidth } = useCellSize();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      setCellWidth(
        calculateColumnWidth({
          rowWidth: entry.contentRect.width,
          intervalWidth,
          columnCount,
        }),
      );
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, [setCellWidth, intervalWidth, columnCount]);

  return (
    <div ref={ref} className={styles.root}>
      <div className={styles.corner} style={{ minWidth: intervalWidth }} />
      {groups.map(([group, resources]) => (
        <div key={group} className={clsx(styles.group, classes?.group)}>
          {renderGroupHeader?.({ group, resources })}
          <div className={styles.resources}>
            {resources.map((resource) => (
              <div
                key={resource.id}
                className={clsx(styles.resource, classes?.resource)}
                style={{ width: cellWidth }}
                data-testid="calendar-resource"
              >
                {renderResource({ resource })}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
