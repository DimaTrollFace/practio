import type { CalendarRenderEventProps } from '@/shared/components/calendar';
import type { Appointment } from '../../../types/appointment';
import { EventCard } from './event-card';

export const renderEvent = (props: CalendarRenderEventProps<Appointment>) => (
  <EventCard {...props} />
);
