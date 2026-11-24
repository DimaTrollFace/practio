import { useResizeActions } from './resize';

/** True while an event in the surrounding `Calendar` is being resized. */
export function useCalendarIsResizing(): boolean {
  return useResizeActions().isResizing;
}
