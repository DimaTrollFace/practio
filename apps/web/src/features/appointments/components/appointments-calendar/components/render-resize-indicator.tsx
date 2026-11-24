import type { CalendarRenderResizeIndicatorProps } from '@/shared/components/calendar';
import { ResizeIndicator } from './resize-indicator';

export const renderResizeIndicator = (
  props: CalendarRenderResizeIndicatorProps,
) => <ResizeIndicator {...props} />;
