import type { CalendarRenderResizeHandlerProps } from '@/shared/components/calendar';
import { ResizeHandler } from './resize-handler';

export const renderResizeHandler = (
  props: CalendarRenderResizeHandlerProps,
) => <ResizeHandler {...props} />;
