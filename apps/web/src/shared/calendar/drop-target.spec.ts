import { parseTime } from '@practio/dates';
import { describe, expect, it } from 'vitest';
import type { CalendarDragSource, CalendarResource } from './calendar-types';
import { getDropTarget } from './drop-target';

const interval = (start: string, end: string, date = '2026-11-19') => ({
  date,
  start: parseTime(start),
  end: parseTime(end),
});

const resource = (id: string): CalendarResource => ({
  id,
  title: id,
  data: null,
  workingSlots: [],
});

const source: CalendarDragSource = {
  event: {
    id: 'e1',
    resourceId: 'room-1',
    data: null,
    ...interval('09:00', '10:30'),
  },
  resource: resource('room-1'),
  duration: 90,
  rect: { top: 0, left: 0, width: 100, height: 150 },
};

describe('getDropTarget', () => {
  it('moves the event to the cell day and start, keeping its length and source', () => {
    const over = {
      resource: resource('room-2'),
      interval: interval('13:00', '13:30', '2026-11-20'),
    };

    expect(getDropTarget({ source, over })).toEqual({
      event: source.event,
      resource: source.resource,
      toResource: over.resource,
      toInterval: interval('13:00', '14:30', '2026-11-20'),
    });
  });

  it('keeps a zero-length event droppable', () => {
    const target = getDropTarget({
      source: { ...source, duration: 0 },
      over: {
        resource: resource('room-1'),
        interval: interval('13:00', '13:30', '2026-11-20'),
      },
    });

    expect(target?.toInterval).toEqual(
      interval('13:00', '13:00', '2026-11-20'),
    );
  });

  it('is null without a source or a cell under it', () => {
    const over = {
      resource: resource('room-1'),
      interval: interval('13:00', '13:30', '2026-11-20'),
    };

    expect(getDropTarget({ source: undefined, over })).toBeNull();
    expect(getDropTarget({ source, over: undefined })).toBeNull();
  });
});
