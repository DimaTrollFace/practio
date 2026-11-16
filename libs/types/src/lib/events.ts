/** Any function that receives `Args`; its return value is ignored. */
export type Handler<Args extends unknown[] = unknown[]> = (
  ...args: Args
) => unknown;

/** Anything with `preventDefault`, e.g. a React synthetic event or a native DOM event. */
export type PreventableEvent = {
  preventDefault(): void;
};

/** Anything with `stopPropagation`, e.g. a React synthetic event or a native DOM event. */
export type PropagatingEvent = {
  stopPropagation(): void;
};

/** Non-character `KeyboardEvent.key` values that are commonly handled. */
export type NamedKey =
  | 'Enter'
  | 'Escape'
  | 'Tab'
  | ' '
  | 'Backspace'
  | 'Delete'
  | 'ArrowUp'
  | 'ArrowDown'
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'Home'
  | 'End'
  | 'PageUp'
  | 'PageDown';

/** A `KeyboardEvent.key` value: autocompletes `NamedKey`, still accepts any other key (e.g. 'a'). */
// `string & {}` keeps the union from collapsing to plain `string`, so autocomplete survives.
export type KeyboardKey = NamedKey | (string & {});
