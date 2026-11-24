import { Controller, useFormContext } from 'react-hook-form';
import { useFieldProps } from '@/shared/hooks/use-field-props';
import { Input } from '@/shared/components/input';
import type { WorkingSlotInput } from '../../model/working-slot-input';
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
        render={(renderProps) => (
          <Input
            {...getFieldProps(renderProps)}
            type="time"
            size="small"
            required
            disableClearable
            disabled={disabled}
            data-testid="working-slot-start-time"
          />
        )}
      />
      <Controller
        control={control}
        name="endTime"
        render={(renderProps) => (
          <Input
            {...getFieldProps(renderProps)}
            type="time"
            size="small"
            required
            disableClearable
            disabled={disabled}
            data-testid="working-slot-end-time"
          />
        )}
      />
    </div>
  );
}
