import { isDayOfWeek } from '@practio/dates';
import { FormProvider } from 'react-hook-form';
import { useTypedParams } from 'react-router-typesafe-routes';
import { routes } from '@/shared/config/routes';
import { useCreateWorkingSlotMutation } from '../../api/working-slots';
import { useWorkingSlotForm } from '../../hooks/use-working-slot-form';
import { workingSlotFormDefaults } from '../../utils/working-slot-input';
import {
  BaseWorkingSlotForm,
  type BaseWorkingSlotsCreateProps,
} from '../base-working-slots';
import { WorkingSlotFields } from './working-slot-fields';

// A new slot on the employee's weekly schedule, on the column's day.
export function WorkingSlotCreateContainer({
  dayOfWeek,
  onClose,
}: BaseWorkingSlotsCreateProps) {
  const { id: employeeId } = useTypedParams(routes.employees.detail);
  const [createWorkingSlot] = useCreateWorkingSlotMutation();
  const { form, submit, isSaving } = useWorkingSlotForm({
    defaultValues: workingSlotFormDefaults,
    save: (values) => {
      // The board's days come from getISODay, so this only narrows the type.
      if (!isDayOfWeek(dayOfWeek)) {
        throw new RangeError(`Invalid day of week ${dayOfWeek}`);
      }

      return createWorkingSlot({ employeeId, body: { dayOfWeek, ...values } });
    },
    onSaved: onClose,
  });

  return (
    <FormProvider {...form}>
      <BaseWorkingSlotForm
        isLoading={isSaving}
        onClose={onClose}
        onSubmit={submit}
      >
        <WorkingSlotFields disabled={isSaving} />
      </BaseWorkingSlotForm>
    </FormProvider>
  );
}
