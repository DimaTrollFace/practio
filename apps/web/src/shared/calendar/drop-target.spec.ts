import { describe, expect, it } from 'vitest';
import type { CalendarDragSource, CalendarResource } from './calendar-types';
import { getDropTarget } from './drop-target';

const at = (time: string) => new Date(`2026-11-19T${time}:00Z`);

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
    start: at('09:00'),
    end: at('10:30'),
  },
  resource: resource('room-1'),
  duration: 90,
  rect: { top: 0, left: 0, width: 100, height: 150 },
};

describe('getDropTarget', () => {
  it('moves the event to the cell start, keeping its length and source', () => {
    const over = {
      resource: resource('room-2'),
      interval: { start: at('13:00'), end: at('13:30') },
    };

    expect(getDropTarget({ source, over })).toEqual({
      event: source.event,
      resource: source.resource,
      toResource: over.resource,
      toInterval: { start: at('13:00'), end: at('14:30') },
    });
  });

  it('keeps a zero-length event droppable', () => {
    const target = getDropTarget({
      source: { ...source, duration: 0 },
      over: {
        resource: resource('room-1'),
        interval: { start: at('13:00'), end: at('13:30') },
      },
    });

    expect(target?.toInterval).toEqual({
      start: at('13:00'),
      end: at('13:00'),
    });
  });

  it('is null without a source or a cell under it', () => {
    const over = {
      resource: resource('room-1'),
      interval: { start: at('13:00'), end: at('13:30') },
    };

    expect(getDropTarget({ source: undefined, over })).toBeNull();
    expect(getDropTarget({ source, over: undefined })).toBeNull();
  });
});
