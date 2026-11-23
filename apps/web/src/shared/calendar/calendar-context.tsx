import { createContext, type ReactNode, useContext } from 'react';
import type {
  CalendarConfig,
  CalendarInterval,
  CalendarResource,
  CalendarValidators,
} from './calendar-types';

export interface CalendarColumn<
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  resource: CalendarResource<R, W>;
  /** Position from the inline start. */
  index: number;
}

export interface CalendarContextValue<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  config: CalendarConfig;
  /** The shown columns by resource id. */
  columns: Record<string, CalendarColumn<R, W>>;
  validators: CalendarValidators<E, R, W>;
}

const CalendarContext = createContext<CalendarContextValue | null>(null);

export interface CalendarProviderProps<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
> {
  value: CalendarContextValue<E, R, W>;
  children: ReactNode;
}

/** Shares the grid settings, columns and validators that the `Calendar` props define. */
export function CalendarProvider<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>({ value, children }: CalendarProviderProps<E, R, W>) {
  return (
    <CalendarContext.Provider value={value as unknown as CalendarContextValue}>
      {children}
    </CalendarContext.Provider>
  );
}

/** @throws Error outside `CalendarProvider`. */
export function useCalendar<
  E = unknown,
  R = unknown,
  W extends CalendarInterval = CalendarInterval,
>(): CalendarContextValue<E, R, W> {
  const context = useContext(CalendarContext);

  if (!context) {
    throw new Error('useCalendar must be used within a CalendarProvider');
  }

  return context as unknown as CalendarContextValue<E, R, W>;
}
