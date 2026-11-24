import { FormControl, mergeSlotProps } from '@mui/material';
import {
  DatePicker as MuiDatePicker,
  type DatePickerProps as MuiDatePickerProps,
} from '@mui/x-date-pickers/DatePicker';
import type { FocusEventHandler, ReactNode } from 'react';
import { InputLabel } from '@/shared/components/input';

export type DatePickerProps = MuiDatePickerProps & {
  required?: boolean;
  /** Combined with the picker's own validation (e.g. `disableFuture`). */
  error?: boolean;
  helperText?: ReactNode;
  /** Defaults to true, like `Input`. */
  fullWidth?: boolean;
  onBlur?: FocusEventHandler;
};

// MUI's own field (editable day/month/year sections, clear and calendar
// buttons) with the label above it, like `Input`.
export function DatePicker({
  label,
  required,
  error,
  helperText,
  fullWidth = true,
  onBlur,
  slotProps,
  ...rest
}: DatePickerProps) {
  return (
    <FormControl error={error} fullWidth={fullWidth}>
      {label && <InputLabel required={required}>{label}</InputLabel>}
      <MuiDatePicker
        {...rest}
        slotProps={{
          ...slotProps,
          field: mergeSlotProps(slotProps?.field, { clearable: true }),
          textField: mergeSlotProps(slotProps?.textField, {
            required,
            // `undefined` lets the field show its own validation errors.
            error: error || undefined,
            helperText,
            fullWidth,
            onBlur,
          }),
        }}
      />
    </FormControl>
  );
}
