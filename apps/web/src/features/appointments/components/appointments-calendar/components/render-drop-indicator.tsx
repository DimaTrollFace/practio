import type { CalendarRenderDropIndicatorProps } from '@/shared/components/calendar';
import type { Appointment } from '../../../types/appointment';
import { DropIndicator } from './drop-indicator';

export const renderDropIndicator = (
  props: CalendarRenderDropIndicatorProps<Appointment>,
) => <DropIndicator {...props} />;
