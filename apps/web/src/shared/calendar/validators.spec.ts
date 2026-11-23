import { parseTime } from '@practio/dates';
import { describe, expect, it } from 'vitest';
import type { CalendarResource } from './calendar-types';
import {
  defaultValidateCanDrop,
  defaultValidateCellAvailable,
  defaultValidResize,
} from './validators';

const interval = (start: string, end: string) => ({
  date: '2026-11-19',
  start: parseTime(start),
  end: parseTime(end),
});

const resource: CalendarResource = {
  id: 'room-1',
  title: 'Room 1',
  data: null,
  workingSlots: [interval('09:00', '12:00')],
};
const event = {
  id: 'e1',
  resourceId: 'room-1',
  data: null,
  ...interval('09:00', '10:00'),
};

describe('default validators', () => {
  it('allow a drop or resize inside the target working slots', () => {
    const props = {
      event,
      resource,
      toResource: resource,
      toInterval: interval('10:00', '11:00'),
    };

    expect(defaultValidateCanDrop(props)).toBe(true);
    expect(defaultValidResize(props)).toBe(true);
  });

  it('refuse a drop or resize past the working slots', () => {
    const props = {
      event,
      resource,
      toResource: resource,
      toInterval: interval('11:30', '12:30'),
    };

    expect(defaultValidateCanDrop(props)).toBe(false);
    expect(defaultValidResize(props)).toBe(false);
  });

  it('check the target resource, not the source one', () => {
    const closed = { ...resource, id: 'room-2', workingSlots: [] };

    expect(
      defaultValidateCanDrop({
        event,
        resource,
        toResource: closed,
        toInterval: interval('10:00', '11:00'),
      }),
    ).toBe(false);
  });

  it('mark a cell available only inside a working slot', () => {
    expect(
      defaultValidateCellAvailable({
        resource,
        events: [],
        interval: interval('11:30', '12:00'),
      }),
    ).toBe(true);
    expect(
      defaultValidateCellAvailable({
        resource,
        events: [],
        interval: interval('12:00', '12:30'),
      }),
    ).toBe(false);
  });
});
