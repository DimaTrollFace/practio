import {
  APPOINTMENT_STATUSES,
  AppointmentStatus,
} from './appointment-status.js';
import {
  checkIsCreatableStatus,
  checkIsTransitionAllowed,
} from './appointment-transitions.js';

const { Scheduled, Confirmed, Arrived, Completed, Cancelled, NoShow } =
  AppointmentStatus;

// Every allowed change of status; any pair not listed is refused.
const ALLOWED: readonly [AppointmentStatus, AppointmentStatus][] = [
  [Scheduled, Confirmed],
  [Scheduled, Arrived],
  [Scheduled, Cancelled],
  [Scheduled, NoShow],
  [Confirmed, Scheduled],
  [Confirmed, Arrived],
  [Confirmed, Cancelled],
  [Confirmed, NoShow],
  [Arrived, Completed],
  [Cancelled, Scheduled],
];

function checkIsListed([from, to]: [AppointmentStatus, AppointmentStatus]) {
  return ALLOWED.some(([a, b]) => a === from && b === to);
}

const CHANGES = APPOINTMENT_STATUSES.flatMap((from) =>
  APPOINTMENT_STATUSES.filter((to) => to !== from).map(
    (to) => [from, to] as [AppointmentStatus, AppointmentStatus],
  ),
);
const REFUSED = CHANGES.filter((change) => !checkIsListed(change));

describe('checkIsTransitionAllowed', () => {
  it.each(APPOINTMENT_STATUSES)('keeps %s', (status) => {
    expect(checkIsTransitionAllowed({ from: status, to: status })).toBe(true);
  });

  it.each(ALLOWED)('allows %s → %s', (from, to) => {
    expect(checkIsTransitionAllowed({ from, to })).toBe(true);
  });

  it.each(REFUSED)('refuses %s → %s', (from, to) => {
    expect(checkIsTransitionAllowed({ from, to })).toBe(false);
  });
});

describe('checkIsCreatableStatus', () => {
  it.each([Scheduled, Confirmed])('creates %s', (status) => {
    expect(checkIsCreatableStatus(status)).toBe(true);
  });

  it.each([Arrived, Completed, Cancelled, NoShow])(
    'does not create %s',
    (status) => {
      expect(checkIsCreatableStatus(status)).toBe(false);
    },
  );
});
