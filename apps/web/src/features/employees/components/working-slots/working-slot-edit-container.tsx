import { FormProvider } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useTypedParams } from 'react-router-typesafe-routes';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useAppDispatch } from '@/shared/store';
import {
  invalidateWorkingSlots,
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
  slot,
  onView,
}: BaseWorkingSlotsEditProps<WorkingSlotDto>) {
  const { t } = useTranslate();
  const { id: employeeId } = useTypedParams(routes.employees.detail);
  const dispatch = useAppDispatch();
  const [updateWorkingSlot] = useUpdateWorkingSlotMutation();
  const { form, submit, isSaving } = useWorkingSlotForm({
    defaultValues: { startTime: slot.startTime, endTime: slot.endTime },
    save: (values) =>
      updateWorkingSlot({
        employeeId,
        slotId: slot.id,
        // Only the times change; the slot stays on its day.
        body: values,
      }),
    onSaved: onView,
    onGone: () => {
      toast.error(t('employee-schedule-slot-gone'));
      dispatch(invalidateWorkingSlots(employeeId));
    },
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
