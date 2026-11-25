import {
  CALENDAR_STEP_MINUTES,
  type CalendarStepMinutes,
  TIME_PATTERN,
} from '@practio/dates';
import { type InferType, mixed, object, string } from 'yup';
import { TIME_ZONES } from '@/shared/hooks/use-source-timezones';

const time = () =>
  string().default('').required().matches(TIME_PATTERN, 'rule-invalid');

// The same limits as the API's UpdateClinicSettingsRequestDto.
export const clinicSettingsInputSchema = object({
  title: string().default('').trim().max(100).required(),
  description: string().default('').trim().max(300),
  timeZone: string().default('').oneOf(TIME_ZONES).required(),
  calendarStartTime: time(),
  calendarEndTime: time().test(
    'after-start',
    'calendar-end-after-start',
    (calendarEndTime, context) => {
      const calendarStartTime: string = context.parent.calendarStartTime ?? '';
      const isStartComplete = TIME_PATTERN.test(calendarStartTime);
      const isEndComplete = TIME_PATTERN.test(calendarEndTime);
      // The time rule reports an incomplete time; this one waits for both.
      if (!isStartComplete || !isEndComplete) return true;

      // Zero-padded `HH:mm` strings sort like the times they hold.
      const isEndAfterStart = calendarEndTime > calendarStartTime;

      return isEndAfterStart;
    },
  ),
  calendarStepMinutes: mixed<CalendarStepMinutes>()
    .oneOf(CALENDAR_STEP_MINUTES)
    .default(30)
    .required(),
});

/** What the form submits after validation. */
export type ClinicSettingsInput = InferType<typeof clinicSettingsInputSchema>;
