import type { CalendarValidators } from './calendar-types';
import { checkIsIntervalInside } from './intervals';

/**
 * What the calendar allows when its `validators` prop leaves a check out:
 * any event may be dragged and resized, but only inside working slots.
 * Custom validators can build on these, e.g. `DEFAULT_VALIDATORS.checkIsDropAllowed(props)`.
 */
export const DEFAULT_VALIDATORS: CalendarValidators = {
  checkIsDraggable: () => true,
  checkIsResizable: () => true,
  /** Drops only inside the target resource's working slots. */
  checkIsDropAllowed: ({ toInterval, toResource }) =>
    checkIsIntervalInside(toInterval, toResource.workingSlots),
  /** Resizes only inside the resource's working slots. */
  checkIsResizeAllowed: ({ toInterval, toResource }) =>
    checkIsIntervalInside(toInterval, toResource.workingSlots),
  /** A cell is available when it lies inside one of the resource's working slots. */
  checkIsCellAvailable: ({ interval, resource }) =>
    checkIsIntervalInside(interval, resource.workingSlots),
};
