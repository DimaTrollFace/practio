import { useMergeRef } from '@/shared/hooks/use-merge-ref';
import { Clear } from '@mui/icons-material';

import {
  FormControl,
  FormLabel,
  formLabelClasses,
  IconButton,
  IconButtonProps,
  InputAdornment,
  mergeSlotProps,
  TextField,
  TextFieldProps,
  useTheme,
} from '@mui/material';
import React, { memo, useCallback, useRef } from 'react';

interface LabelProps {
  error?: boolean;
  children: React.ReactNode;
  required?: boolean;
}
export const InputLabel: React.FC<LabelProps> = ({ children, required }) => {
  if (!children) return null;
  return (
    <FormLabel
      component="div"
      required={required}
      sx={{
        mb: 0.5,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        // MUI colours the asterisk only on error; keep it red always.
        [`& .${formLabelClasses.asterisk}`]: { color: 'error.main' },
      }}
    >
      {children}
    </FormLabel>
  );
};

interface Props {
  disableClearable?: boolean;
  onClear?: (e: React.MouseEvent) => void;
  ClearIconProps?: Partial<IconButtonProps>;
  readOnly?: boolean;
  Field?: typeof TextField;
}

export type InputProps = Props & TextFieldProps;
const Component = ({
  disableClearable = false,
  onClear,
  ClearIconProps,
  ref,
  readOnly = false,
  fullWidth = true,
  Field: FieldComponent = TextField,
  ...props
}: InputProps) => {
  const value = props.value === null ? '' : props.value;

  const inputRef = useRef<HTMLInputElement>(null);
  const mergedInputRef = useMergeRef(inputRef, ref, props.inputRef || null);

  const _onClear = useCallback(
    (e: React.MouseEvent) => {
      const input = inputRef.current;
      if (input) {
        const lastValue = input.value;
        input.value = '';
        const event = new Event('input', { bubbles: true });
        // @ts-expect-error correct type
        const tracker = input._valueTracker;
        if (tracker) {
          tracker.setValue(lastValue);
        }
        input.dispatchEvent(event);
      }
      if (onClear) {
        onClear(e);
      }
    },
    [onClear],
  );

  const isClearIconShown = !disableClearable && !readOnly && !!value;

  const { palette } = useTheme();

  const clearIcon = isClearIconShown ? (
    <InputAdornment position="end">
      <IconButton
        {...ClearIconProps}
        disabled={props.disabled}
        onClick={_onClear}
        size={'small'}
      >
        <Clear fontSize={'small'} sx={{ color: palette.grey[500] }} />
      </IconButton>
    </InputAdornment>
  ) : null;

  const label = props.label;

  // Always forward slotProps (Autocomplete attaches input refs via
  // slotProps.htmlInput / slotProps.input). Previously `disableClearable`
  // set slotProps to undefined and wiped those refs → focus() on null.
  const slotProps = {
    ...props.slotProps,
    input: mergeSlotProps(
      props.slotProps?.input,
      isClearIconShown ? { readOnly, endAdornment: clearIcon } : { readOnly },
    ),
  };

  return (
    <FormControl error={props.error} fullWidth={fullWidth}>
      {label && <InputLabel required={props.required}>{label}</InputLabel>}
      <FieldComponent
        inputRef={mergedInputRef}
        fullWidth={fullWidth}
        {...props}
        label={undefined}
        value={value}
        slotProps={slotProps}
      />
    </FormControl>
  );
};

export const Input = memo(Component) as typeof Component;
