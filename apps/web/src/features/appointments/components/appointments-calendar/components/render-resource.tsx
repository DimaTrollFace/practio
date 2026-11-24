import type { CalendarRenderResourceProps } from '@/shared/components/calendar';
import type { CalendarColumnData } from '../../../utils/calendar-mapping';
import { Resource } from './resource';

export const renderResource = (
  props: CalendarRenderResourceProps<CalendarColumnData>,
) => <Resource {...props} />;
