import { ForwardedRef } from 'react';

export const useMergeRef = <T>(...refs: (ForwardedRef<T> | undefined)[]) => {
  return (instance: T | null | undefined) => {
    refs.forEach((ref) => {
      const value = instance ?? null;
      if (!ref) return;
      if (typeof ref === 'function') {
        ref(value);
        return;
      }
      ref.current = value;
    });
  };
};
