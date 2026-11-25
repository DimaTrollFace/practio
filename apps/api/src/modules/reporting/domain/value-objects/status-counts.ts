import { APPOINTMENT_STATUSES, AppointmentStatus } from '@practio/appointments';

/** How many appointments are in each status; every status is present. */
export type StatusCounts = Record<AppointmentStatus, number>;

export function createStatusCounts(): StatusCounts {
  const entries = APPOINTMENT_STATUSES.map((status) => [status, 0] as const);

  return Object.fromEntries(entries) as StatusCounts;
}

export function sumStatusCounts(counts: readonly StatusCounts[]): StatusCounts {
  const total = createStatusCounts();
  for (const count of counts) {
    for (const status of APPOINTMENT_STATUSES) {
      total[status] += count[status];
    }
  }

  return total;
}
