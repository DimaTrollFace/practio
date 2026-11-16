import { createContext, type ReactNode, useContext } from 'react';
import type { UseListStateReturn } from './types';

const ListStateContext = createContext<UseListStateReturn<object> | null>(null);

export interface ListStateProviderProps<F> {
  /** The result of `useListState`. */
  value: UseListStateReturn<F>;
  children: ReactNode;
}

export const ListStateProvider = <F extends object>({
  value,
  children,
}: ListStateProviderProps<F>) => (
  <ListStateContext.Provider
    value={value as unknown as UseListStateReturn<object>}
  >
    {children}
  </ListStateContext.Provider>
);

/** Reads the list state from the nearest `ListStateProvider`. */
export const useListStateContext = <F extends object>() => {
  const context = useContext(ListStateContext);

  if (!context) {
    throw new Error(
      'useListStateContext must be used inside ListStateProvider',
    );
  }

  // The provider stores one F per subtree; the caller names it.
  return context as unknown as UseListStateReturn<F>;
};
