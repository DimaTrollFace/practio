import type {
  CalendarValidatorCellProps,
  CalendarValidatorProps,
  CalendarValidators,
} from './calendar-types';
import { isIntervalInside } from './intervals';

export const defaultValidateCanDrag = (): boolean => true;

export const defaultValidateCanResize = (): boolean => true;

/** Drops only inside the target resource's working slots. */
export const defaultValidateCanDrop = ({
  toInterval,
  toResource,
}: CalendarValidatorProps): boolean =>
  isIntervalInside(toInterval, toResource.workingSlots);

/** Resizes only inside the resource's working slots. */
export const defaultValidResize = ({
  toInterval,
  toResource,
}: CalendarValidatorProps): boolean =>
  isIntervalInside(toInterval, toResource.workingSlots);

/** A cell is available when it lies inside one of the resource's working slots. */
export const defaultValidateCellAvailable = ({
  interval,
  resource,
}: CalendarValidatorCellProps): boolean =>
  isIntervalInside(interval, resource.workingSlots);

export const DEFAULT_VALIDATORS: CalendarValidators = {
  canDrag: defaultValidateCanDrag,
  canResize: defaultValidateCanResize,
  canDrop: defaultValidateCanDrop,
  validResize: defaultValidResize,
  cellAvailable: defaultValidateCellAvailable,
};
