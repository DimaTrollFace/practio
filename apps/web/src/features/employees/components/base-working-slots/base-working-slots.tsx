import { type ComponentType, useMemo } from 'react';
import { atTime } from '@practio/dates';
import { useDayjs, useTimeZone } from '@/shared/i18n';
import { BaseWorkingSlotHead } from './base-working-slot-head';
import { BaseWorkingSlotExistContainer } from './base-working-slot-exist-container';
import { BaseWorkingSlotNewContainer } from './base-working-slot-new-container';
import styles from './base-working-slots.module.scss';
import clsx from 'clsx';
import type {
  BaseWorkingSlotsCreateProps,
  BaseWorkingSlotsEditProps,
  WorkingSlotSchedule,
  BaseWorkingSlotsViewProps,
} from './types';

/**
 * The building block for a weekly slots board: one column per day of the
 * given week, each with its slots and an add button. It owns layout and
 * view/edit/create switching only; the caller supplies the containers that
 * load, render and save slots, so a schedule and its overrides can share it.
 */
export interface BaseWorkingSlotsProps<S extends WorkingSlotSchedule> {
  orientation?: 'vertical' | 'horizontal';
  /** Hides the add buttons; the view container decides how to lock its slot. */
  readOnly?: boolean;
  /** The days to show, one column each (see `useWeek`). */
  dates: Date[];
  /** Shows each column's date under its weekday, for date-bound slots. */
  isDateShown?: boolean;
  schedules: S[];
  ComponentCreateContainer: ComponentType<BaseWorkingSlotsCreateProps>;
  ComponentViewContainer: ComponentType<BaseWorkingSlotsViewProps<S>>;
  ComponentEditContainer: ComponentType<BaseWorkingSlotsEditProps<S>>;
}

export const BaseWorkingSlots = <S extends WorkingSlotSchedule>({
  schedules,
  dates,
  isDateShown = false,
  orientation = 'horizontal',
  readOnly = false,
  ComponentCreateContainer,
  ComponentViewContainer,
  ComponentEditContainer,
}: BaseWorkingSlotsProps<S>) => {
  const toDayjs = useDayjs();
  const timeZone = useTimeZone();

  const items = useMemo(() => {
    return dates.map((date) => {
      // The column's day on the clinic's clocks.
      const day = toDayjs(date);
      const dayOfWeek = day.isoWeekday();
      const workingSlots = schedules
        .filter((schedule) => schedule.dayOfWeek === dayOfWeek)
        .map((schedule) => {
          // The instants the clinic's clocks show these times on this day;
          // `useFormatDate` reads them back on the same clocks.
          return {
            ...schedule,
            start: atTime({ day, time: schedule.startTime, timeZone }).toDate(),
            end: atTime({ day, time: schedule.endTime, timeZone }).toDate(),
          };
        })
        .sort((a, b) => {
          return a.start.getTime() - b.start.getTime();
        });

      return {
        date,
        dayOfWeek,
        workingSlots,
      };
    });
  }, [schedules, dates, toDayjs, timeZone]);

  return (
    <div
      className={clsx(styles.root, styles[orientation])}
      data-testid="base-working-slots"
    >
      {items.map((item) => {
        const workingSlots = item.workingSlots;
        return (
          <div
            key={item.dayOfWeek}
            className={styles.column}
            data-testid={`base-working-slots-day-${item.dayOfWeek}`}
          >
            <BaseWorkingSlotHead
              date={item.date}
              isDateShown={isDateShown}
              className={styles.header}
            />
            <div className={styles.group}>
              {workingSlots.map((workingSlot) => {
                return (
                  <BaseWorkingSlotExistContainer
                    key={workingSlot.id}
                    dayOfWeek={item.dayOfWeek}
                    slot={workingSlot}
                    ComponentViewContainer={ComponentViewContainer}
                    ComponentEditContainer={ComponentEditContainer}
                  />
                );
              })}
              {!readOnly && (
                <BaseWorkingSlotNewContainer
                  ComponentCreateContainer={ComponentCreateContainer}
                  dayOfWeek={item.dayOfWeek}
                  date={item.date}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
