import {
  APPOINTMENT_STATUSES,
  AppointmentStatus,
  checkIsDurationAllowed,
  checkIsWithinBookingHorizon,
  TIME_GRID_MINUTES,
} from '@practio/appointments';
import {
  type ClinicMoment,
  type Dayjs,
  dayjs,
  parseTime,
  TIME_PATTERN,
} from '@practio/dates';
import { type InferType, mixed, object, string } from 'yup';
import type { CreateAppointmentInput } from '../api/appointments-api';

// A blank optional field: the API sends it as null, the form holds '', and
// toAppointmentBody sends '' back as null.
const optionalText = (max: number) =>
  string()
    .default('')
    .transform((value) => value ?? '')
    .trim()
    .max(max);

// A complete `HH:mm` on the booking time grid.
const time = () =>
  string()
    .default('')
    .required()
    .matches(TIME_PATTERN, 'rule-invalid')
    .test('on-time-grid', 'appointment-off-time-grid', (value) => {
      const isComplete = TIME_PATTERN.test(value);
      if (!isComplete) return true;

      const minutes = parseTime(value);

      return minutes % TIME_GRID_MINUTES === 0;
    });

// The start and end of the form as minutes, or undefined while either is
// incomplete.
function readMinuteRange({
  startTime,
  endTime,
}: {
  startTime: string;
  endTime: string;
}) {
  const isStartComplete = TIME_PATTERN.test(startTime);
  const isEndComplete = TIME_PATTERN.test(endTime);
  const isComplete = isStartComplete && isEndComplete;
  if (!isComplete) return undefined;

  const start = parseTime(startTime);
  const end = parseTime(endTime);

  return { start, end };
}

/** What the form passes to the schema besides the values (useForm `context`). */
export interface AppointmentInputContext {
  /** The clinic's current moment; without it the booking horizon is not checked. */
  now?: ClinicMoment;
}

// The same rules as the API's CreateAppointmentRequestDto.
export const appointmentInputSchema = object({
  patientId: string().nullable().default(null).required(),
  employeeId: string().nullable().default(null).required(),
  // The exact object the picker emits, so it never re-syncs and drops a
  // half-typed date.
  date: mixed<Dayjs>()
    .nullable()
    .default(null)
    // The API's `YYYY-MM-DD`: Day.js reads it as a local day, never shifted.
    .transform((value: unknown) =>
      typeof value === 'string' ? dayjs(value) : value,
    )
    .required()
    .test('valid-date', 'rule-invalid', (value) => value.isValid())
    .test('within-horizon', 'appointment-too-far-ahead', (value, context) => {
      const { now } = (context.options.context ??
        {}) as AppointmentInputContext;
      if (!now) return true;
      if (!value.isValid()) return true;

      const date = value.format('YYYY-MM-DD');

      return checkIsWithinBookingHorizon({ date, now });
    }),
  startTime: time(),
  endTime: time()
    .test('after-start', 'appointment-end-after-start', (endTime, context) => {
      const startTime: string = context.parent.startTime ?? '';
      const range = readMinuteRange({ startTime, endTime });
      if (!range) return true;

      return range.end > range.start;
    })
    .test(
      'duration-allowed',
      'appointment-invalid-duration',
      (endTime, context) => {
        const startTime: string = context.parent.startTime ?? '';
        const range = readMinuteRange({ startTime, endTime });
        if (!range) return true;
        // An end before the start has its own message.
        if (range.end <= range.start) return true;

        return checkIsDurationAllowed(range);
      },
    ),
  status: mixed<AppointmentStatus>()
    .oneOf(APPOINTMENT_STATUSES)
    .nullable()
    .default(AppointmentStatus.Scheduled)
    .required(),
  reason: optionalText(500),
  notes: optionalText(2000),
  // A cancelled appointment says why.
  cancellationReason: optionalText(500).when('status', {
    is: AppointmentStatus.Cancelled,
    then: (schema) =>
      schema.required('appointment-cancellation-reason-required'),
  }),
});

/** What the form submits after validation. */
export type AppointmentInput = InferType<typeof appointmentInputSchema>;

export const appointmentFormDefaults = appointmentInputSchema.getDefault();

/** Values a new appointment starts with, e.g. from a calendar cell. */
export interface AppointmentPrefill {
  patientId?: string;
  employeeId?: string;
  /** `YYYY-MM-DD`. */
  date?: string;
  /** `HH:mm`. */
  startTime?: string;
  /** `HH:mm`. */
  endTime?: string;
}

const blankToNull = (value: string) => value || null;

/** The request body for create and update; null clears an optional detail. */
export function toAppointmentBody(
  values: AppointmentInput,
): CreateAppointmentInput {
  const isCancelled = values.status === AppointmentStatus.Cancelled;

  return {
    patientId: values.patientId,
    employeeId: values.employeeId,
    date: values.date.format('YYYY-MM-DD'),
    startTime: values.startTime,
    endTime: values.endTime,
    status: values.status,
    reason: blankToNull(values.reason),
    notes: blankToNull(values.notes),
    // Only a cancelled appointment keeps why it was cancelled.
    cancellationReason: isCancelled
      ? blankToNull(values.cancellationReason)
      : null,
  };
}
