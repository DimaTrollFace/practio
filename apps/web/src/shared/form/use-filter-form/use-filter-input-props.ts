import { composeFunctions } from '@practio/utils';
import { type KeyboardEvent, useCallback } from 'react';
import type {
  ControllerRenderProps,
  FieldPath,
  FieldValues,
} from 'react-hook-form';
import type { InputProps } from '@/shared/components/input';
import { onKey } from '@/shared/utils/event-handlers';
import {
  type FieldRenderProps,
  useFieldProps,
  type UseFieldPropsOptions,
} from '../use-field-props';

type FilterInputShared = Partial<InputProps> & {
  applyFilters: () => void;
};

type FilterInputFieldProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> = Omit<ControllerRenderProps<TFieldValues, TName>, 'onBlur'> & {
  label: undefined;
  placeholder: string;
  error: boolean;
  helperText: undefined;
  onKeyDown: (event: KeyboardEvent) => void;
  onBlur: () => void;
  onClear: () => void;
};

/** Maps Controller render props to `Input` props; field props win over `shared`. */
export type FilterInputPropsMapper<T extends FilterInputShared> = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(
  renderProps: FieldRenderProps<TFieldValues, TName>,
  options?: UseFieldPropsOptions,
) => Omit<
  T,
  'applyFilters' | keyof FilterInputFieldProps<TFieldValues, TName>
> &
  FilterInputFieldProps<TFieldValues, TName>;

/**
 * Props for an `Input` in a filter form: a placeholder but no label or helper
 * text, and `applyFilters` runs on Enter, blur and clear.
 * Pass a stable `shared` object, or the mapper is recreated on every render.
 */
export const useFilterInputProps = <T extends FilterInputShared>(
  shared: T,
): FilterInputPropsMapper<T> => {
  const getFieldProps = useFieldProps();

  return useCallback(
    (
      renderProps: FieldRenderProps<FieldValues, FieldPath<FieldValues>>,
      options?: UseFieldPropsOptions,
    ) => {
      const { applyFilters, ...rest } = shared;

      return {
        ...rest,
        ...getFieldProps(renderProps, options),
        label: undefined,
        helperText: undefined,
        onKeyDown: onKey('Enter', applyFilters),
        onBlur: composeFunctions(renderProps.field.onBlur, applyFilters),
        onClear: applyFilters,
      };
    },
    [shared, getFieldProps],
  ) as FilterInputPropsMapper<T>;
};
