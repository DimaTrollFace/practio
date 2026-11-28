import { AppointmentStatus } from '@practio/appointments';
import { type ClinicMoment, parseTime } from '@practio/dates';
import { Role } from '@practio/permissions';
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CalendarInterval } from '@/shared/components/calendar';
import type { Appointment } from '../../../types/appointment';
import {
  type AppointmentResource,
  factoryEventAdapter,
} from '../../../utils/calendar-mapping';
import {
  type UseCalendarValidatorsArgs,
  useCalendarValidators,
} from './use-calendar-validators';

// Today is 2026-11-24 and it is 12:00 at the clinic.
const TODAY = '2026-11-24';
const NOW: ClinicMoment = { date: TODAY, minutes: parseTime('12:00') };

const at = (from: string, to: string, date = TODAY): CalendarInterval => ({
  date,
  start: parseTime(from),
  end: parseTime(to),
});

function appointment(overrides: Partial<Appointment>): Appointment {
  return {
    id: 'a1',
    patientId: 'p1',
    patient: {
      id: 'p1',
      firstName: 'Olena',
      lastName: 'Kovalenko',
      middleName: null,
    },
    employeeId: 'e1',
    date: TODAY,
    startTime: '14:00',
    endTime: '14:30',
    status: AppointmentStatus.Scheduled,
    reason: null,
    notes: null,
    cancellationReason: null,
    ...overrides,
  };
}

const toEvent = factoryEventAdapter();

// An employee's column today, working 09:00–18:00.
const column = (employeeId: string): AppointmentResource => ({
  id: `${TODAY}:${employeeId}`,
  title: employeeId,
  data: {
    date: TODAY,
    employee: {
      id: employeeId,
      firstName: employeeId,
      lastName: '',
      role: Role.Doctor,
    },
  },
  workingSlots: [at('09:00', '18:00')],
});

const anna = column('e1');
const boris = column('e2');

// A day just past the 12-month booking horizon, with the same working hours.
const FAR = '2027-11-25';
const annaFar: AppointmentResource = {
  ...anna,
  id: `${FAR}:e1`,
  data: { ...anna.data, date: FAR },
  workingSlots: [at('09:00', '18:00', FAR)],
};
const moved = appointment({});

function renderValidators(args: Partial<UseCalendarValidatorsArgs> = {}) {
  const { result } = renderHook(() =>
    useCalendarValidators({
      events: [moved].map(toEvent),
      now: NOW,
      isWriteAllowed: true,
      ...args,
    }),
  );

  return result.current;
}

/** What the drop and resize validators get for `moved` going to `to`. */
const placing = (to: CalendarInterval, toResource = anna) => ({
  event: toEvent(moved),
  resource: anna,
  toInterval: to,
  toResource,
});

/** What the drag and resize-start validators get for an appointment in place. */
const inPlace = (item: Appointment) => {
  const event = toEvent(item);

  return { event, resource: anna, toInterval: event, toResource: anna };
};

describe('useCalendarValidators', () => {
  describe('picking up an appointment', () => {
    it('lets a future appointment be dragged and resized', () => {
      const validators = renderValidators();

      expect(validators.checkIsDraggable?.(inPlace(moved))).toBe(true);
      expect(validators.checkIsResizable?.(inPlace(moved))).toBe(true);
    });

    it('locks everything without write access', () => {
      const validators = renderValidators({ isWriteAllowed: false });

      expect(validators.checkIsDraggable?.(inPlace(moved))).toBe(false);
      expect(validators.checkIsResizable?.(inPlace(moved))).toBe(false);
    });

    it('locks an appointment that has started', () => {
      const started = appointment({ startTime: '11:30', endTime: '12:30' });
      const validators = renderValidators({ events: [started].map(toEvent) });

      expect(validators.checkIsDraggable?.(inPlace(started))).toBe(false);
    });

    it.each([
      AppointmentStatus.Completed,
      AppointmentStatus.Cancelled,
      AppointmentStatus.NoShow,
    ])('locks a %s appointment', (status) => {
      const locked = appointment({ status });
      const validators = renderValidators({ events: [locked].map(toEvent) });

      expect(validators.checkIsDraggable?.(inPlace(locked))).toBe(false);
      expect(validators.checkIsResizable?.(inPlace(locked))).toBe(false);
    });
  });

  describe('dropping and resizing', () => {
    it('allows a free future time inside working hours', () => {
      const validators = renderValidators();
      const props = placing(at('15:00', '15:30'), boris);

      expect(validators.checkIsDropAllowed?.(props)).toBe(true);
      expect(
        validators.checkIsResizeAllowed?.(placing(at('14:00', '15:00'))),
      ).toBe(true);
    });

    it('refuses a time outside working hours', () => {
      const validators = renderValidators();
      const props = placing(at('17:30', '18:30'));

      expect(validators.checkIsDropAllowed?.(props)).toBe(false);
      expect(validators.checkIsResizeAllowed?.(props)).toBe(false);
    });

    it('refuses a time that has started', () => {
      const validators = renderValidators();
      const props = placing(at('11:30', '12:00'));

      expect(validators.checkIsDropAllowed?.(props)).toBe(false);
      expect(validators.checkIsResizeAllowed?.(props)).toBe(false);
    });

    it('refuses a resize past 8 hours', () => {
      const validators = renderValidators();
      const tomorrow = '2026-11-25';
      const annaTomorrow: AppointmentResource = {
        ...anna,
        id: `${tomorrow}:e1`,
        data: { ...anna.data, date: tomorrow },
        workingSlots: [at('08:00', '20:00', tomorrow)],
      };
      const resizing = (from: string, to: string) =>
        placing(at(from, to, tomorrow), annaTomorrow);

      expect(
        validators.checkIsResizeAllowed?.(resizing('09:00', '17:30')),
      ).toBe(false);
      expect(
        validators.checkIsResizeAllowed?.(resizing('09:00', '17:00')),
      ).toBe(true);
    });

    it('refuses a time past the booking horizon', () => {
      const validators = renderValidators();
      const props = placing(at('10:00', '10:30', FAR), annaFar);

      expect(validators.checkIsDropAllowed?.(props)).toBe(false);
    });

    it('refuses a time the employee is busy, even with an appointment the search hides', () => {
      // Not on the calendar (no event), but loaded: the API would refuse it.
      const hidden = appointment({
        id: 'a2',
        patientId: 'p2',
        employeeId: 'e2',
        startTime: '15:00',
        endTime: '16:00',
      });
      const validators = renderValidators({
        events: [moved, hidden].map(toEvent),
      });

      expect(
        validators.checkIsDropAllowed?.(placing(at('15:30', '16:00'), boris)),
      ).toBe(false);
    });

    it('refuses a time the patient is busy with another employee', () => {
      const other = appointment({
        id: 'a2',
        employeeId: 'e2',
        startTime: '16:00',
        endTime: '16:30',
      });
      const validators = renderValidators({
        events: [moved, other].map(toEvent),
      });

      expect(
        validators.checkIsDropAllowed?.(placing(at('16:00', '16:30'))),
      ).toBe(false);
    });

    it('allows a time a cancelled appointment freed', () => {
      const cancelled = appointment({
        id: 'a2',
        patientId: 'p2',
        startTime: '16:00',
        endTime: '16:30',
        status: AppointmentStatus.Cancelled,
      });
      const validators = renderValidators({
        events: [moved, cancelled].map(toEvent),
      });

      expect(
        validators.checkIsDropAllowed?.(placing(at('16:00', '16:30'))),
      ).toBe(true);
    });

    it('lets an appointment overlap its own old time', () => {
      const validators = renderValidators();

      expect(
        validators.checkIsResizeAllowed?.(placing(at('13:30', '14:30'))),
      ).toBe(true);
    });
  });

  describe('free cells', () => {
    const cell = (interval: CalendarInterval) => ({
      interval,
      resource: anna,
      events: [],
    });

    it('offers a future working cell', () => {
      const validators = renderValidators();

      expect(
        validators.checkIsCellAvailable?.(cell(at('12:00', '12:30'))),
      ).toBe(true);
    });

    it('does not offer a cell that has started or is outside working hours', () => {
      const validators = renderValidators();

      expect(
        validators.checkIsCellAvailable?.(cell(at('11:30', '12:00'))),
      ).toBe(false);
      expect(
        validators.checkIsCellAvailable?.(cell(at('18:00', '18:30'))),
      ).toBe(false);
    });

    it('does not offer a cell under an appointment in its column', () => {
      const validators = renderValidators();

      expect(
        validators.checkIsCellAvailable?.(cell(at('14:00', '14:30'))),
      ).toBe(false);
    });

    it('offers a cell a cancelled appointment freed', () => {
      const cancelled = appointment({
        id: 'a2',
        patientId: 'p2',
        startTime: '16:00',
        endTime: '16:30',
        status: AppointmentStatus.Cancelled,
      });
      const validators = renderValidators({
        events: [moved, cancelled].map(toEvent),
      });

      expect(
        validators.checkIsCellAvailable?.(cell(at('16:00', '16:30'))),
      ).toBe(true);
    });

    it("offers a cell under another employee's appointment", () => {
      const borisAppointment = appointment({
        id: 'a3',
        employeeId: boris.data.employee.id,
        startTime: '15:00',
        endTime: '15:30',
      });
      const validators = renderValidators({
        events: [moved, borisAppointment].map(toEvent),
      });

      expect(
        validators.checkIsCellAvailable?.(cell(at('15:00', '15:30'))),
      ).toBe(true);
    });

    it('does not offer a cell past the booking horizon', () => {
      const validators = renderValidators();
      const farCell = {
        interval: at('10:00', '10:30', FAR),
        resource: annaFar,
        events: [],
      };

      expect(validators.checkIsCellAvailable?.(farCell)).toBe(false);
    });

    it('offers cells even without write access; the cell hides its "+"', () => {
      const validators = renderValidators({ isWriteAllowed: false });

      expect(
        validators.checkIsCellAvailable?.(cell(at('15:00', '15:30'))),
      ).toBe(true);
    });
  });

  it('keeps the same validators while its inputs stay the same', () => {
    const args = {
      events: [moved].map(toEvent),
      now: NOW,
      isWriteAllowed: true,
    };
    const { result, rerender } = renderHook(() => useCalendarValidators(args));
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });
});
