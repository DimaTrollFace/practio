import type {
  KeyboardKey,
  PreventableEvent,
  PropagatingEvent,
} from '@practio/types';
import type { KeyboardEvent } from 'react';

/** Returns a keyboard handler that runs `cb` only for `key` (e.g. 'Enter', 'Escape'). */
export const onKey =
  <T extends Element = Element>(
    key: KeyboardKey,
    cb: (event: KeyboardEvent<T>) => void,
  ) =>
  (event: KeyboardEvent<T>) => {
    if (event.key === key) {
      cb(event);
    }
  };

export const preventDefault = (event: PreventableEvent) => {
  event.preventDefault();
};

export const stopPropagation = (event: PropagatingEvent) => {
  event.stopPropagation();
};

export const stopAndPrevent = (event: PreventableEvent & PropagatingEvent) => {
  event.stopPropagation();
  event.preventDefault();
};
