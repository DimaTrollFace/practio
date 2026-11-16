import isEqual from 'lodash/isEqual';
import pick from 'lodash/pick';
import { useCallback } from 'react';
import {
  type FieldValues,
  useForm,
  type UseFormProps,
  type UseFormReturn,
} from 'react-hook-form';

export type UseFilterFormProps<
  TFieldValues extends FieldValues = FieldValues,
  TContext = unknown,
> = Omit<UseFormProps<TFieldValues, TContext>, 'defaultValues' | 'values'> & {
  /**
   * The applied filters. When they change from outside (e.g. Redux), the form
   * resets to them. Pass `resetOptions: { keepDirtyValues: true }` to keep the
   * fields the user is editing.
   */
  defaultValues: TFieldValues;
  /** Receives the form values once they are valid and differ from `defaultValues`. */
  onApply: (values: TFieldValues) => void;
};

export type UseFilterFormReturn<
  TFieldValues extends FieldValues = FieldValues,
  TContext = unknown,
> = UseFormReturn<TFieldValues, TContext> & {
  /** Validates the form and calls `onApply` if the values changed. */
  applyFilters: () => Promise<void>;
};

export const useFilterForm = <
  TFieldValues extends FieldValues = FieldValues,
  TContext = unknown,
>({
  defaultValues,
  onApply,
  ...props
}: UseFilterFormProps<TFieldValues, TContext>): UseFilterFormReturn<
  TFieldValues,
  TContext
> => {
  // `values` is deep-compared by react-hook-form, which resets the form when it changes.
  const result = useForm<TFieldValues, TContext>({
    ...props,
    values: defaultValues,
  });

  const { getValues, trigger } = result;

  const applyFilters = useCallback(async () => {
    const values = getValues();

    // `defaultValues` may hold keys without a field (e.g. page), so compare fields only.
    const oldValues = pick(defaultValues, Object.keys(values));

    if (isEqual(oldValues, values)) return;

    const isValid = await trigger();

    if (!isValid) return;

    onApply(values);
  }, [getValues, defaultValues, onApply, trigger]);

  return { ...result, applyFilters };
};
