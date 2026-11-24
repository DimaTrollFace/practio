import { composeFunctions } from '@practio/utils';
import { type SyntheticEvent, useCallback } from 'react';
import type {
  ControllerRenderProps,
  FieldPath,
  FieldValues,
} from 'react-hook-form';
import type {
  SelectOption,
  SelectOptionValue,
  SelectProps,
} from '@/shared/components/select';
import {
  type FieldRenderProps,
  useFieldProps,
  type UseFieldPropsOptions,
} from '../use-field-props';

type FilterSelectShared<
  Option,
  Value extends SelectOptionValue,
  Multiple extends boolean | undefined,
> = Partial<SelectProps<Option, Value, Multiple>> & {
  applyFilters: () => void;
};

type FilterSelectFieldProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
> = Omit<ControllerRenderProps<TFieldValues, TName>, 'onChange'> & {
  label: undefined;
  placeholder: string;
  error: boolean;
  helperText: undefined;
  fullWidth: true;
  onChange: (event: SyntheticEvent, value: unknown) => void;
};

/** Maps Controller render props to `Select` props; field props win over `shared`. */
export type FilterSelectPropsMapper<T> = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(
  renderProps: FieldRenderProps<TFieldValues, TName>,
  options?: UseFieldPropsOptions,
) => Omit<
  T,
  'applyFilters' | keyof FilterSelectFieldProps<TFieldValues, TName>
> &
  FilterSelectFieldProps<TFieldValues, TName>;

/**
 * Props for a `Select` in a filter form: a placeholder but no label or helper
 * text, and `applyFilters` runs as soon as an option is picked.
 * Pass a stable `shared` object, or the mapper is recreated on every render.
 */
export const useFilterSelectProps = <
  Option = SelectOption,
  Value extends SelectOptionValue = SelectOptionValue,
  Multiple extends boolean | undefined = false,
  T extends FilterSelectShared<Option, Value, Multiple> = FilterSelectShared<
    Option,
    Value,
    Multiple
  >,
>(
  shared: T,
): FilterSelectPropsMapper<T> => {
  const getFieldProps = useFieldProps();

  return useCallback(
    (
      renderProps: FieldRenderProps<FieldValues, FieldPath<FieldValues>>,
      options?: UseFieldPropsOptions,
    ) => {
      const { applyFilters, ...rest } = shared;
      // Autocomplete calls onChange(event, value). react-hook-form would read
      // the value from event.target, so the field gets the value alone.
      const onFieldChange = (_event: SyntheticEvent, value: unknown) =>
        renderProps.field.onChange(value);

      return {
        ...rest,
        ...getFieldProps(renderProps, options),
        label: undefined,
        helperText: undefined,
        fullWidth: true,
        onChange: composeFunctions(onFieldChange, applyFilters),
      };
    },
    [shared, getFieldProps],
  ) as FilterSelectPropsMapper<T>;
};
