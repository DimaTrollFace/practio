import { parseTime } from '@practio/dates';
import { screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { Calendar } from './calendar';
import type {
  CalendarEvent,
  CalendarRenderCellProps,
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

// 09:00–11:00 on the clinic's wall clock.
const date = '2026-11-19';
const start = parseTime('09:00');
const end = parseTime('11:00');

const resource = (id: string): CalendarResource => ({
  id,
  title: id,
  data: null,
  workingSlots: [{ date, start, end }],
});
const resources = [resource('room-1'), resource('room-2')];

const event = (id: string, resourceId: string): CalendarEvent => ({
  id,
  resourceId,
  data: null,
  date,
  start: parseTime('09:30'),
  end: parseTime('10:00'),
});

describe('Calendar', () => {
  it('renders a header and a cell per row for each resource', () => {
    renderWithProviders(
      <Calendar
        start={start}
        end={end}
        date={date}
        resources={resources}
        events={[]}
      />,
    );

    expect(screen.getAllByTestId('calendar-resource')).toHaveLength(2);
    // 2 hours of 30-minute rows, in 2 columns.
    expect(screen.getAllByTestId('calendar-cell')).toHaveLength(8);
  });

  it('lets only events that share a column expand on hover', () => {
    const overlapping = { ...event('e2', 'room-1'), end: parseTime('10:30') };

    renderWithProviders(
      <Calendar
        start={start}
        end={end}
        date={date}
        resources={resources}
        events={[event('e1', 'room-1'), overlapping, event('e3', 'room-2')]}
      />,
    );

    const [first, second, alone] = screen.getAllByTestId('calendar-event');

    expect(first.className).toMatch(/expandable/);
    expect(second.className).toMatch(/expandable/);
    expect(alone.className).not.toMatch(/expandable/);
  });

  it('skips events whose resource is not shown', () => {
    renderWithProviders(
      <Calendar
        start={start}
        end={end}
        date={date}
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
        date={date}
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

  it('places an event on its clock row and labels the rows with clock times', () => {
    renderWithProviders(
      <Calendar
        start={start}
        end={end}
        date={date}
        resources={resources}
        events={[event('e1', 'room-1')]}
        intervalDimensions={{ height: 40 }}
      />,
    );

    // 09:30 is one 30-minute row below 09:00.
    const item = screen.getByTestId('calendar-event');
    expect(item.style.top).toBe('40px');
    expect(item.style.height).toBe('40px');
    expect(screen.getByText('09:00')).toBeTruthy();
    expect(screen.getByText('10:30')).toBeTruthy();
  });

  it('gives each column the day from adjustInterval', () => {
    const days: Record<string, string> = {
      'room-1': '2026-11-19',
      'room-2': '2026-11-20',
    };

    renderWithProviders(
      <Calendar
        start={start}
        end={end}
        date={date}
        resources={resources}
        events={[]}
        adjustInterval={({ interval, resource }) => ({
          ...interval,
          date: days[resource.id],
        })}
        renderCell={({ resource, interval }: CalendarRenderCellProps) => (
          <span data-testid={`cell-${resource.id}-${interval.date}`} />
        )}
      />,
    );

    expect(screen.getAllByTestId('cell-room-1-2026-11-19')).toHaveLength(4);
    expect(screen.getAllByTestId('cell-room-2-2026-11-20')).toHaveLength(4);
  });

  it('passes div props to the root', () => {
    renderWithProviders(
      <Calendar
        data-testid="schedule"
        aria-label="schedule"
        start={start}
        end={end}
        date={date}
        resources={resources}
        events={[]}
      />,
    );

    expect(screen.getByTestId('schedule').getAttribute('aria-label')).toBe(
      'schedule',
    );
  });
});
