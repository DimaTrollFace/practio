import { APPOINTMENT_STATUSES, AppointmentStatus } from '@practio/appointments';
import { type Dayjs, dayjs, TIME_PATTERN } from '@practio/dates';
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

const time = () =>
  string().default('').required().matches(TIME_PATTERN, 'rule-invalid');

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
    .test('valid-date', 'rule-invalid', (value) => value.isValid()),
  startTime: time(),
  endTime: time().test(
    'after-start',
    'appointment-end-after-start',
    (endTime, context) => {
      const startTime: string = context.parent.startTime ?? '';

      if (!TIME_PATTERN.test(startTime) || !TIME_PATTERN.test(endTime)) {
        return true;
      }

      // Zero-padded `HH:mm` strings sort like the times they hold.
      return endTime > startTime;
    },
  ),
  status: mixed<AppointmentStatus>()
    .oneOf(APPOINTMENT_STATUSES)
    .nullable()
    .default(AppointmentStatus.Scheduled)
    .required(),
  reason: optionalText(500),
  notes: optionalText(2000),
  cancellationReason: optionalText(500),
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
