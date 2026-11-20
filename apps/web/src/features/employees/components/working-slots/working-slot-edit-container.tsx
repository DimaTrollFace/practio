import { FormProvider } from 'react-hook-form';
import { useTypedParams } from 'react-router-typesafe-routes';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/router';
import {
  useUpdateWorkingSlotMutation,
  type WorkingSlotDto,
} from '../../api/working-slots';
import { useWorkingSlotForm } from '../../hooks/use-working-slot-form';
import {
  BaseWorkingSlotForm,
  type BaseWorkingSlotsEditProps,
} from '../base-working-slots';
import { WorkingSlotFields } from './working-slot-fields';

// Changes the times of one slot; the day stays the column's.
export function WorkingSlotEditContainer({
  dayOfWeek,
  slot,
  onView,
}: BaseWorkingSlotsEditProps<WorkingSlotDto>) {
  const { t } = useTranslate();
  const { id: employeeId } = useTypedParams(routes.employees.detail);
  const [updateWorkingSlot] = useUpdateWorkingSlotMutation();
  const { form, submit, isSaving } = useWorkingSlotForm({
    employeeId,
    defaultValues: { startTime: slot.startTime, endTime: slot.endTime },
    save: (values) =>
      updateWorkingSlot({
        employeeId,
        slotId: slot.id,
        body: { dayOfWeek, ...values },
      }),
    onSaved: onView,
  });

  return (
    <FormProvider {...form}>
      <BaseWorkingSlotForm
        isLoading={isSaving}
        onClose={onView}
        onSubmit={submit}
        submitLabel={t('action-save')}
      >
        <WorkingSlotFields disabled={isSaving} />
      </BaseWorkingSlotForm>
    </FormProvider>
  );
}
