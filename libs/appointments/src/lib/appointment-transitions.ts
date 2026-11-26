import { AppointmentStatus } from './appointment-status.js';

// The statuses each status may change to. Keeping the same status is always
// allowed and is not listed. Completed and no-show are final: they record what
// happened. A cancelled appointment may only be restored to scheduled.
export const ALLOWED_TRANSITIONS: Readonly<
  Record<AppointmentStatus, readonly AppointmentStatus[]>
> = {
  [AppointmentStatus.Scheduled]: [
    AppointmentStatus.Confirmed,
    AppointmentStatus.Arrived,
    AppointmentStatus.Cancelled,
    AppointmentStatus.NoShow,
  ],
  [AppointmentStatus.Confirmed]: [
    AppointmentStatus.Scheduled,
    AppointmentStatus.Arrived,
    AppointmentStatus.Cancelled,
    AppointmentStatus.NoShow,
  ],
  [AppointmentStatus.Arrived]: [AppointmentStatus.Completed],
  [AppointmentStatus.Completed]: [],
  [AppointmentStatus.Cancelled]: [AppointmentStatus.Scheduled],
  [AppointmentStatus.NoShow]: [],
};

export interface StatusTransition {
  from: AppointmentStatus;
  to: AppointmentStatus;
}

/** True when an appointment in `from` may be set to `to`. */
export function checkIsTransitionAllowed({
  from,
  to,
}: StatusTransition): boolean {
  if (from === to) return true;

  return ALLOWED_TRANSITIONS[from].includes(to);
}

/** Statuses a new appointment may start in: the visit has not happened yet. */
export const CREATABLE_STATUSES: readonly AppointmentStatus[] = [
  AppointmentStatus.Scheduled,
  AppointmentStatus.Confirmed,
];

export function checkIsCreatableStatus(status: AppointmentStatus): boolean {
  return CREATABLE_STATUSES.includes(status);
}
