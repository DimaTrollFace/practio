import { FormProvider } from 'react-hook-form';
import { useTypedParams } from 'react-router-typesafe-routes';
import { useFormatDate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useCreateWorkingSlotOverrideMutation } from '../../api/working-slot-overrides';
import { useWorkingSlotForm } from '../../hooks/use-working-slot-form';
import { workingSlotFormDefaults } from '../../model/working-slot-input';
import {
  BaseWorkingSlotForm,
  type BaseWorkingSlotsCreateProps,
} from '../base-working-slots';
import { WorkingSlotFields } from '../working-slots';

// A new override on the column's date.
export function WorkingSlotOverrideCreateContainer({
  date,
  onClose,
}: BaseWorkingSlotsCreateProps) {
  const { id: employeeId } = useTypedParams(routes.employees.detail);
  const formatDate = useFormatDate();
  const [createOverride] = useCreateWorkingSlotOverrideMutation();
  const { form, submit, isSaving } = useWorkingSlotForm({
    defaultValues: workingSlotFormDefaults,
    save: (values) =>
      createOverride({
        employeeId,
        // Formatted on the clinic's clocks: the column's clinic day.
        body: { date: formatDate(date, 'YYYY-MM-DD'), ...values },
      }),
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
