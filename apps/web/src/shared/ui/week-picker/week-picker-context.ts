import type { Dayjs } from '@practio/dates';
import { createContext, useContext } from 'react';

export interface WeekPickerContextValue {
  /** Start of the chosen week, on the clinic's clocks. */
  weekStart: Dayjs;
  /** The day under the pointer, or null; its week is highlighted. */
  hoveredDay: Dayjs | null;
  onHoverDay: (day: Dayjs | null) => void;
}

// How the calendar's day cells learn the chosen and hovered weeks: the day
// slot's props are typed by MUI, so extra values travel through context.
export const WeekPickerContext = createContext<WeekPickerContextValue | null>(
  null,
);

export function useWeekPickerContext(): WeekPickerContextValue {
  const value = useContext(WeekPickerContext);
  if (!value) throw new Error('WeekPickerDay must render inside WeekPicker.');

  return value;
}
