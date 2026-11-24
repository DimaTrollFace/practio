import { Controller, useFormContext } from 'react-hook-form';
import { useFieldProps } from '@/shared/hooks/use-field-props';
import { TimePicker } from '@/shared/components/time-picker';
import type { WorkingSlotInput } from '../../utils/working-slot-input';
import styles from './working-slot-fields.module.scss';

export interface WorkingSlotFieldsProps {
  disabled: boolean;
}

// Start and end of a slot. Render inside the slot form's `FormProvider`.
export function WorkingSlotFields({ disabled }: WorkingSlotFieldsProps) {
  const getFieldProps = useFieldProps();
  const { control } = useFormContext<WorkingSlotInput>();

  return (
    <div className={styles.root}>
      <Controller
        control={control}
        name="startTime"
        render={(renderProps) => {
          const { ref, placeholder, ...fieldProps } =
            getFieldProps(renderProps);

          return (
            <TimePicker
              {...fieldProps}
              // RHF focuses the first invalid field through this ref.
              inputRef={ref}
              size="small"
              required
              disabled={disabled}
              data-testid="working-slot-start-time"
            />
          );
        }}
      />
      <Controller
        control={control}
        name="endTime"
        render={(renderProps) => {
          const { ref, placeholder, ...fieldProps } =
            getFieldProps(renderProps);

          return (
            <TimePicker
              {...fieldProps}
              inputRef={ref}
              size="small"
              required
              disabled={disabled}
              data-testid="working-slot-end-time"
            />
          );
        }}
      />
    </div>
  );
}
