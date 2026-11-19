import { ForwardedRef } from 'react';

export const useMergeRef = <T>(...refs: (ForwardedRef<T> | undefined)[]) => {
  return (instance: T | null | undefined) => {
    refs.forEach((ref) => {
      if (typeof ref === 'function') {
        ref(instance ?? null);
      } else if (ref) {
        ref.current = instance ?? null;
      }
    });
  };
};
