import { FormControl, mergeSlotProps } from '@mui/material';
import {
  TimePicker as MuiTimePicker,
  type TimePickerProps as MuiTimePickerProps,
} from '@mui/x-date-pickers/TimePicker';
import { type Dayjs, dayjs, TIME_PATTERN } from '@practio/dates';
import { type FocusEventHandler, type ReactNode, useState } from 'react';
import { InputLabel } from '@/shared/components/input';

const FORMAT = 'HH:mm';

export type TimePickerProps = Omit<
  MuiTimePickerProps,
  'value' | 'onChange' | 'ampm'
> & {
  /** `HH:mm`, or '' when empty. */
  value: string;
  /** Gets `HH:mm`, or '' while the time is empty or incomplete. */
  onChange: (value: string) => void;
  required?: boolean;
  /** Combined with the picker's own validation. */
  error?: boolean;
  helperText?: ReactNode;
  /** Defaults to true, like `Input`. */
  fullWidth?: boolean;
  size?: 'small' | 'medium';
  onBlur?: FocusEventHandler;
};

const toDayjs = (value: string): Dayjs | null =>
  TIME_PATTERN.test(value) ? dayjs(value, FORMAT, true) : null;

// MUI's own 24h time field with the label above it, like `Input`. The form
// holds `HH:mm` strings; the picker's Dayjs stays here, so a half-typed time
// keeps showing what was typed while the form sees ''.
export function TimePicker({
  value,
  onChange,
  label,
  required,
  error,
  helperText,
  fullWidth = true,
  size,
  onBlur,
  slotProps,
  ...rest
}: TimePickerProps) {
  const [picked, setPicked] = useState(() => toDayjs(value));
  const [syncedValue, setSyncedValue] = useState(value);

  // A value set from outside (reset, loaded data) replaces what was picked.
  if (value !== syncedValue) {
    setSyncedValue(value);
    setPicked(toDayjs(value));
  }

  const handleChange = (next: Dayjs | null) => {
    const nextValue = next?.isValid() ? next.format(FORMAT) : '';

    setPicked(next);
    setSyncedValue(nextValue);
    onChange(nextValue);
  };

  return (
    <FormControl error={error} fullWidth={fullWidth}>
      {label && <InputLabel required={required}>{label}</InputLabel>}
      <MuiTimePicker
        {...rest}
        ampm={false}
        value={picked}
        onChange={handleChange}
        slotProps={{
          ...slotProps,
          textField: mergeSlotProps(slotProps?.textField, {
            required,
            // `undefined` lets the field show its own validation errors.
            error: error || undefined,
            helperText,
            fullWidth,
            size,
            onBlur,
          }),
        }}
      />
    </FormControl>
  );
}
