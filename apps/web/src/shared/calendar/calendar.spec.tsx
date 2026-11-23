import { screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { Calendar } from './calendar';
import type {
  CalendarEvent,
  CalendarRenderEventProps,
  CalendarRenderResourceProps,
  CalendarResource,
} from './calendar-types';

// jsdom has no ResizeObserver: the column width stays at 0, which is enough
// to check what renders.
beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
});

// 09:00–11:00 on the test clinic's clocks (Europe/Warsaw, UTC+1 in November).
const at = (time: string) => new Date(`2026-11-19T${time}:00Z`);
const start = at('08:00');
const end = at('10:00');

const resource = (id: string): CalendarResource => ({
  id,
  title: id,
  data: null,
  workingSlots: [{ start, end }],
});
const resources = [resource('room-1'), resource('room-2')];

const event = (id: string, resourceId: string): CalendarEvent => ({
  id,
  resourceId,
  data: null,
  start: at('08:30'),
  end: at('09:00'),
});

describe('Calendar', () => {
  it('renders a header and a cell per row for each resource', () => {
    renderWithProviders(
      <Calendar start={start} end={end} resources={resources} events={[]} />,
    );

    expect(screen.getAllByTestId('calendar-resource')).toHaveLength(2);
    // 2 hours of 30-minute rows, in 2 columns.
    expect(screen.getAllByTestId('calendar-cell')).toHaveLength(8);
  });

  it('skips events whose resource is not shown', () => {
    renderWithProviders(
      <Calendar
        start={start}
        end={end}
        resources={resources}
        events={[
          event('e1', 'room-1'),
          event('e2', 'room-2'),
          event('e3', 'room-gone'),
        ]}
      />,
    );

    expect(screen.getAllByTestId('calendar-event')).toHaveLength(2);
  });

  it('uses custom renderers in place of the defaults', () => {
    renderWithProviders(
      <Calendar
        start={start}
        end={end}
        resources={resources}
        events={[event('e1', 'room-1')]}
        renderResource={({ resource }: CalendarRenderResourceProps) => (
          <span data-testid={`resource-${resource.id}`} />
        )}
        renderEvent={({ event }: CalendarRenderEventProps) => (
          <span data-testid={`event-${event.id}`} />
        )}
      />,
    );

    expect(screen.getByTestId('resource-room-1')).toBeTruthy();
    expect(screen.getByTestId('resource-room-2')).toBeTruthy();
    expect(screen.getByTestId('event-e1')).toBeTruthy();
  });

  it('passes div props to the root', () => {
    renderWithProviders(
      <Calendar
        data-testid="schedule"
        aria-label="schedule"
        start={start}
        end={end}
        resources={resources}
        events={[]}
      />,
    );

    expect(screen.getByTestId('schedule').getAttribute('aria-label')).toBe(
      'schedule',
    );
  });
});
