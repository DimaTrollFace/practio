import { useCallback } from 'react';
import {
  ControllerFieldState,
  ControllerRenderProps,
  FieldValues,
  FieldPath,
} from 'react-hook-form';
import { useTranslate } from '@/shared/i18n';
import { fieldToLabelKey } from '@/shared/utils/field-to-label-key';

export type FieldRenderProps<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> = {
  field: ControllerRenderProps<TFieldValues, TName>;
  fieldState: ControllerFieldState;
};

export type UseFieldPropsOptions = {
  isLabelTranslated: boolean;
};

type FieldPropsMapper<Shared> = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>(
  renderProps: FieldRenderProps<TFieldValues, TName>,
  options?: UseFieldPropsOptions,
) => ControllerRenderProps<TFieldValues, TName> &
  Shared & {
    label: string;
    error: boolean;
    helperText: string;
    placeholder: string;
  };

export const useFieldProps = <Shared>(
  shared?: Shared,
): FieldPropsMapper<Shared> => {
  const { t } = useTranslate();

  return useCallback(
    (
      renderProps: FieldRenderProps<FieldValues, FieldPath<FieldValues>>,
      options?: UseFieldPropsOptions,
    ) => {
      const { isLabelTranslated = true } = options || {};
      const { field, fieldState } = renderProps;
      const error = fieldState.error;
      return {
        ...field,
        ...shared,
        label: isLabelTranslated
          ? t(fieldToLabelKey(field.name) + '-label')
          : undefined,
        placeholder: isLabelTranslated
          ? t(fieldToLabelKey(field.name) + '-placeholder')
          : undefined,
        error: Boolean(error),
        helperText: error && error.message ? t(error.message) : ' ',
      };
    },
    [t, shared],
  ) as FieldPropsMapper<Shared>;
};
