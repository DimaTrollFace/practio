import { type ComponentType, useMemo } from 'react';
import { eachDayOfInterval, endOfWeek, getISODay, startOfWeek } from 'date-fns';
import { type DayOfWeek, timeToDate } from '@practio/dates';
import { useDateLocale } from '@/shared/i18n';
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
 * current week, each with its slots and an add button. It owns layout and
 * view/edit/create switching only; the caller supplies the containers that
 * load, render and save slots, so a schedule and its overrides can share it.
 */
export interface BaseWorkingSlotsProps<S extends WorkingSlotSchedule> {
  orientation?: 'vertical' | 'horizontal';
  /** IANA zone the schedule times are in, e.g. 'Europe/Kyiv'; defaults to the browser's. */
  timeZone?: string;
  /** Hides the add buttons; the view container decides how to lock its slot. */
  readOnly?: boolean;
  schedules: S[];
  ComponentCreateContainer: ComponentType<BaseWorkingSlotsCreateProps>;
  ComponentViewContainer: ComponentType<BaseWorkingSlotsViewProps<S>>;
  ComponentEditContainer: ComponentType<BaseWorkingSlotsEditProps<S>>;
}

export const BaseWorkingSlots = <S extends WorkingSlotSchedule>({
  schedules,
  orientation = 'horizontal',
  timeZone,
  readOnly = false,
  ComponentCreateContainer,
  ComponentViewContainer,
  ComponentEditContainer,
}: BaseWorkingSlotsProps<S>) => {
  const locale = useDateLocale();

  // The current week; its first day follows the date locale (`useDateLocale`).
  const dates = useMemo(() => {
    const today = new Date();
    const start = startOfWeek(today, { locale });
    const end = endOfWeek(today, { locale });

    return eachDayOfInterval({
      start,
      end,
    });
  }, [locale]);

  const items = useMemo(() => {
    return dates.map((date) => {
      // ISO numbering (Monday 1 … Sunday 7), as `DayOfWeek` in @practio/dates.
      const dayOfWeek = getISODay(date) as DayOfWeek;
      const workingSlots = schedules
        .filter((schedule) => schedule.dayOfWeek === dayOfWeek)
        .map((schedule) => {
          return {
            ...schedule,
            start: timeToDate(schedule.startTime, { date, timeZone }),
            end: timeToDate(schedule.endTime, { date, timeZone }),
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
  }, [schedules, dates, timeZone]);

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
            <BaseWorkingSlotHead date={item.date} className={styles.header} />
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
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
