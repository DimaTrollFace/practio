import { yupResolver } from '@hookform/resolvers/yup';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { type ApiError, isRtkApiError } from '@/shared/api';
import { useTranslate } from '@/shared/i18n';
import { useAppDispatch } from '@/shared/store';
import {
  invalidateWorkingSlots,
  scheduleErrorCode,
} from '../api/working-slots';
import {
  type WorkingSlotInput,
  workingSlotInputSchema,
} from '../model/working-slot-input';

export interface UseWorkingSlotFormOptions {
  /** Whose slots the form saves; refreshed when the slot turns out gone. */
  employeeId: string;
  defaultValues: WorkingSlotInput;
  /** Sends the values; resolves to the RTK Query mutation result. */
  save: (values: WorkingSlotInput) => Promise<unknown>;
  /** Runs after a successful save, e.g. to close the form. */
  onSaved: () => void;
}

// The form behind a working-slot card: validation, saving, and the API's
// errors put back on the form where the user can see them.
export function useWorkingSlotForm({
  employeeId,
  defaultValues,
  save,
  onSaved,
}: UseWorkingSlotFormOptions) {
  const { t } = useTranslate();
  const dispatch = useAppDispatch();
  const form = useForm({
    defaultValues,
    resolver: yupResolver(workingSlotInputSchema),
  });
  const { handleSubmit, setError } = form;

  const submit = handleSubmit(async (values) => {
    const result = await save(values);

    if (!isRtkApiError<ApiError>(result)) {
      onSaved();
      return;
    }

    switch (scheduleErrorCode(result.error)) {
      case 'OVERLAPPING_WORKING_SLOT':
        setError('root', {
          type: 'server',
          message: t('employee-schedule-slot-overlap'),
        });
        return;
      case 'INVALID_TIME_RANGE':
        // Field messages are translation keys; the field translates them.
        setError('endTime', {
          type: 'server',
          message: 'employee-schedule-slot-end-after-start',
        });
        return;
      case 'WORKING_SLOT_NOT_FOUND':
        // Deleted elsewhere: reloading the week drops the slot and unmounts
        // this form, so the message goes to a toast rather than the form.
        toast.error(t('employee-schedule-slot-gone'));
        dispatch(invalidateWorkingSlots(employeeId));
        return;
      default:
        // No message: the form shows its generic "couldn't save" text.
        setError('root.server', { type: 'server' });
    }
  });

  return { form, submit, isSaving: form.formState.isSubmitting };
}
