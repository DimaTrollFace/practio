import ArrowDropDownRoundedIcon from '@mui/icons-material/ArrowDropDownRounded';
import {
  Autocomplete,
  type AutocompleteMappedValue,
  type AutocompleteProps,
  type AutocompleteRenderInputParams,
  type ChipTypeMap,
} from '@mui/material';
import clsx from 'clsx';
import {
  type HTMLAttributes,
  type Key,
  memo,
  type ReactNode,
  type Ref,
} from 'react';
import { useTranslate } from '@/shared/i18n';
import { Input } from '@/shared/components/input';
import { SelectListBox } from './select-list-box';
import styles from './select.module.scss';

export type SelectOptionValue = string | number;

/** Option shape the default getters understand. Other shapes pass their own getters. */
export interface SelectOption<
  Value extends SelectOptionValue = SelectOptionValue,
> {
  id: Value;
  title: string;
  /** `false` renders the option disabled. */
  isActive?: boolean;
}

type BaseProps<
  Option,
  Value extends AutocompleteMappedValue,
  Multiple extends boolean | undefined,
  DisableClearable extends boolean | undefined,
> = AutocompleteProps<
  Option,
  Multiple,
  DisableClearable,
  false,
  ChipTypeMap['defaultComponent'],
  Value
>;

export type SelectProps<
  Option = SelectOption,
  Value extends SelectOptionValue = SelectOptionValue,
  Multiple extends boolean | undefined = false,
  DisableClearable extends boolean | undefined = false,
> = Omit<
  BaseProps<Option, Value, Multiple, DisableClearable>,
  'freeSolo' | 'renderInput' | 'ref'
> & {
  /** Defaults to an `Input` built from `label`, `placeholder` and the error props. */
  renderInput?: BaseProps<
    Option,
    Value,
    Multiple,
    DisableClearable
  >['renderInput'];
  /** Forwarded to the text input, e.g. so a form can focus the field. */
  ref?: Ref<HTMLInputElement>;
  label?: ReactNode;
  placeholder?: string;
  required?: boolean;
  error?: boolean;
  helperText?: ReactNode;
  /** Drawn before the option's label, and before the selected value in a single select. */
  getOptionIcon?: (option: Option) => ReactNode;
};

// The defaults assume the SelectOption shape; any other shape must pass its own getters.
const getDefaultOptionValue = (option: unknown) => (option as SelectOption).id;
const getDefaultOptionLabel = (option: unknown) =>
  (option as SelectOption).title;
const checkIsDefaultOptionDisabled = (option: unknown) =>
  (option as SelectOption).isActive === false;

/**
 * Autocomplete whose value is the option's id (or whatever `getOptionValue`
 * returns), not the option object. MUI resolves ids back to options, so a value
 * stays selected while its options are still loading.
 */
const Component = <
  Option = SelectOption,
  Value extends SelectOptionValue = SelectOptionValue,
  Multiple extends boolean | undefined = false,
  DisableClearable extends boolean | undefined = false,
>({
  ref,
  label,
  placeholder,
  required,
  error,
  helperText,
  renderInput,
  className,
  classes,
  slots,
  slotProps,
  getOptionValue = getDefaultOptionValue as (option: Option) => Value,
  getOptionLabel = getDefaultOptionLabel,
  getOptionDisabled = checkIsDefaultOptionDisabled,
  getOptionIcon,
  ...rest
}: SelectProps<Option, Value, Multiple, DisableClearable>) => {
  const { t } = useTranslate();

  const renderIcon = (option: Option) => (
    <span className={styles.optionIcon}>{getOptionIcon?.(option)}</span>
  );

  // The selected option of a single select, to show its icon in the input.
  const isSingleWithValue = !rest.multiple && rest.value != null;
  const isSelectedIconShown = Boolean(getOptionIcon) && isSingleWithValue;
  const selectedOption = isSelectedIconShown
    ? rest.options.find((option) => getOptionValue(option) === rest.value)
    : undefined;

  const renderDefaultInput = (params: AutocompleteRenderInputParams) => (
    <Input
      {...params}
      slotProps={
        selectedOption === undefined
          ? params.slotProps
          : {
              ...params.slotProps,
              input: {
                ...params.slotProps.input,
                startAdornment: (
                  <>
                    {renderIcon(selectedOption)}
                    {params.slotProps.input.startAdornment}
                  </>
                ),
              },
            }
      }
      inputRef={ref}
      label={label}
      placeholder={placeholder}
      required={required}
      error={error}
      helperText={helperText}
      // Autocomplete renders its own clear button.
      disableClearable
    />
  );

  // MUI's default option, plus the option's value, so tests can pick an
  // option by value instead of by its translated label.
  const renderDefaultOption = (
    { key, ...props }: HTMLAttributes<HTMLLIElement> & { key: Key },
    option: Option,
  ) => (
    <li key={key} {...props} data-option={String(getOptionValue(option))}>
      {getOptionIcon && renderIcon(option)}
      {getOptionLabel(option)}
    </li>
  );

  return (
    <Autocomplete<
      Option,
      Multiple,
      DisableClearable,
      false,
      ChipTypeMap['defaultComponent'],
      Value
    >
      noOptionsText={t('select-no-options')}
      loadingText={t('select-loading')}
      popupIcon={<ArrowDropDownRoundedIcon />}
      getOptionValue={getOptionValue}
      getOptionLabel={getOptionLabel}
      getOptionDisabled={getOptionDisabled}
      renderOption={renderDefaultOption}
      {...rest}
      className={clsx(styles.root, className)}
      classes={{
        tag: styles.tag,
        popupIndicator: styles.popupIndicator,
        ...classes,
      }}
      slots={slots}
      slotProps={{
        ...slotProps,
        listbox: { component: SelectListBox, ...slotProps?.listbox },
      }}
      renderInput={renderInput ?? renderDefaultInput}
    />
  );
};

export const Select = memo(Component) as typeof Component;
