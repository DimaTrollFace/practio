import { yupResolver } from '@hookform/resolvers/yup';
import { useForm } from 'react-hook-form';
import { type ApiError, isRtkApiError } from '@/shared/api';
import { useTranslate } from '@/shared/i18n';
import { scheduleErrorCode } from '../api/working-slots';
import {
  type WorkingSlotInput,
  workingSlotInputSchema,
} from '../model/working-slot-input';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(workingSlotInputSchema);

export interface UseWorkingSlotFormOptions {
  defaultValues: WorkingSlotInput;
  /** Sends the values; resolves to the RTK Query mutation result. */
  save: (values: WorkingSlotInput) => Promise<unknown>;
  /** Runs after a successful save, e.g. to close the form. */
  onSaved: () => void;
  /**
   * Runs when the slot or override was deleted elsewhere: tell the user and
   * reload the board, which drops the slot and unmounts this form.
   */
  onGone?: () => void;
}

// The form behind a working-slot card: validation, saving, and the API's
// errors put back on the form where the user can see them.
export function useWorkingSlotForm({
  defaultValues,
  save,
  onSaved,
  onGone,
}: UseWorkingSlotFormOptions) {
  const { t } = useTranslate();
  const form = useForm({
    defaultValues,
    resolver,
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
      case 'WORKING_SLOT_OVERRIDE_NOT_FOUND':
        if (onGone) {
          onGone();
          return;
        }
        setError('root.server', { type: 'server' });
        return;
      default:
        // No message: the form shows its generic "couldn't save" text.
        setError('root.server', { type: 'server' });
    }
  });

  return { form, submit, isSaving: form.formState.isSubmitting };
}
