import type { CalendarRenderIntervalProps } from '@/shared/components/calendar';
import { Interval } from './interval';

export const renderInterval = (props: CalendarRenderIntervalProps) => (
  <Interval {...props} />
);
