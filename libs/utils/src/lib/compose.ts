import type { Handler } from '@practio/types';

/**
 * Returns a function that calls `primary`, then every defined extra function
 * with the same args, and returns primary's result.
 */
export const composeFunctions =
  <A extends unknown[], R>(
    primary: (...args: A) => R,
    ...rest: (Handler<A> | undefined)[]
  ) =>
  (...args: A): R => {
    const result = primary(...args);
    rest.forEach((fn) => fn?.(...args));
    return result;
  };

/**
 * Async version of `composeFunctions`: awaits `primary`, then runs extras in order.
 * A failing extra is logged and does not break the chain or the result.
 */
export const composeAsyncFunctions =
  <A extends unknown[], R>(
    primary: (...args: A) => R | Promise<R>,
    ...rest: (Handler<A> | undefined)[]
  ) =>
  async (...args: A): Promise<R> => {
    const result = await primary(...args);
    for (const fn of rest) {
      if (!fn) continue;
      try {
        await fn(...args);
      } catch (error) {
        console.error(error);
      }
    }
    return result;
  };
