import { parseTime } from '@practio/dates';
import { describe, expect, it } from 'vitest';
import type { CalendarEvent } from './calendar-types';
import { layoutEvents } from './layout';

interface EventOptions {
  id: string;
  from: string;
  to: string;
  resourceId?: string;
  isTimeFree?: boolean;
}

const makeEvent = ({
  id,
  from,
  to,
  resourceId = 'r1',
  isTimeFree = false,
}: EventOptions): CalendarEvent<null> => ({
  id,
  resourceId,
  date: '2026-11-24',
  start: parseTime(from),
  end: parseTime(to),
  isTimeFree,
  data: null,
});

describe('layoutEvents', () => {
  it('gives an event that overlaps nothing the whole column', () => {
    const lanes = layoutEvents([
      makeEvent({ id: 'a', from: '09:00', to: '10:00' }),
    ]);

    expect(lanes.get('a')).toEqual({ index: 0, count: 1 });
  });

  it('keeps events that only touch in one lane', () => {
    const lanes = layoutEvents([
      makeEvent({ id: 'a', from: '09:00', to: '10:00' }),
      makeEvent({ id: 'b', from: '10:00', to: '11:00' }),
    ]);

    expect(lanes.get('a')).toEqual({ index: 0, count: 1 });
    expect(lanes.get('b')).toEqual({ index: 0, count: 1 });
  });

  it('puts overlapping events side by side, the longer one first', () => {
    const lanes = layoutEvents([
      makeEvent({ id: 'short', from: '09:00', to: '09:30' }),
      makeEvent({ id: 'long', from: '09:00', to: '11:00' }),
    ]);

    expect(lanes.get('long')).toEqual({ index: 0, count: 2 });
    expect(lanes.get('short')).toEqual({ index: 1, count: 2 });
  });

  it('reuses a lane that frees up within a cluster', () => {
    const lanes = layoutEvents([
      makeEvent({ id: 'a', from: '09:00', to: '11:00' }),
      makeEvent({ id: 'b', from: '09:00', to: '09:30' }),
      makeEvent({ id: 'c', from: '10:00', to: '10:30' }),
    ]);

    expect(lanes.get('a')).toEqual({ index: 0, count: 2 });
    expect(lanes.get('b')).toEqual({ index: 1, count: 2 });
    expect(lanes.get('c')).toEqual({ index: 1, count: 2 });
  });

  it('lays out each column on its own', () => {
    const lanes = layoutEvents([
      makeEvent({ id: 'a', from: '09:00', to: '10:00', resourceId: 'r1' }),
      makeEvent({ id: 'b', from: '09:00', to: '10:00', resourceId: 'r2' }),
    ]);

    expect(lanes.get('a')).toEqual({ index: 0, count: 1 });
    expect(lanes.get('b')).toEqual({ index: 0, count: 1 });
  });

  it('puts an event that frees its time after the one holding it', () => {
    const lanes = layoutEvents([
      makeEvent({ id: 'freed', from: '09:00', to: '10:00', isTimeFree: true }),
      makeEvent({ id: 'booked', from: '09:00', to: '10:00' }),
    ]);

    expect(lanes.get('booked')).toEqual({ index: 0, count: 2 });
    expect(lanes.get('freed')).toEqual({ index: 1, count: 2 });
  });

  it('leaves the first lane empty under an event that frees its time', () => {
    const lanes = layoutEvents([
      makeEvent({ id: 'freed', from: '09:00', to: '10:00', isTimeFree: true }),
    ]);

    expect(lanes.get('freed')).toEqual({ index: 1, count: 2 });
  });
});
