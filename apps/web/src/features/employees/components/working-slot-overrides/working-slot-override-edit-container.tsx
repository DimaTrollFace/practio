import { FormProvider } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useTypedParams } from 'react-router-typesafe-routes';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useAppDispatch } from '@/shared/store';
import {
  invalidateWorkingSlotOverrides,
  useUpdateWorkingSlotOverrideMutation,
} from '../../api/working-slot-overrides';
import { useWorkingSlotForm } from '../../hooks/use-working-slot-form';
import type { WorkingSlotOverrideSchedule } from '../../utils/working-slot-override-schedule';
import {
  BaseWorkingSlotForm,
  type BaseWorkingSlotsEditProps,
} from '../base-working-slots';
import { WorkingSlotFields } from '../working-slots';

// Changes the times of one override; its date stays the same.
export function WorkingSlotOverrideEditContainer({
  slot,
  onView,
}: BaseWorkingSlotsEditProps<WorkingSlotOverrideSchedule>) {
  const { t } = useTranslate();
  const { id: employeeId } = useTypedParams(routes.employees.detail);
  const dispatch = useAppDispatch();
  const [updateOverride] = useUpdateWorkingSlotOverrideMutation();
  const { form, submit, isSaving } = useWorkingSlotForm({
    defaultValues: { startTime: slot.startTime, endTime: slot.endTime },
    save: (values) =>
      updateOverride({ employeeId, overrideId: slot.id, body: values }),
    onSaved: onView,
    onGone: () => {
      toast.error(t('employee-schedule-override-gone'));
      dispatch(invalidateWorkingSlotOverrides(employeeId));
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
