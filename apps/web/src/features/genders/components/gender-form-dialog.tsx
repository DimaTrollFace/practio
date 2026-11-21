import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  type DialogProps,
  DialogTitle,
} from '@mui/material';
import { yupResolver } from '@hookform/resolvers/yup';
import { useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { isRtkApiError } from '@/shared/api';
import { useFieldProps } from '@/shared/form';
import { useTranslate } from '@/shared/i18n';
import { Input } from '@/shared/ui';
import {
  useCreateGenderMutation,
  useUpdateGenderMutation,
} from '../api/genders';
import { type GenderInput, genderInputSchema } from '../model/gender-input';
import type { Gender } from '../types/gender';
import { GenderDeleteButton } from './gender-delete-button';

const CONFLICT = 409;

export interface GenderFormDialogProps {
  /** The gender to edit; without it the dialog creates a new one. */
  gender?: Gender;
  onClose: () => void;
}

// Create and edit in one dialog: a gender has a single field, so it needs no
// page. Mount it only while open, so each opening starts from fresh values.
export function GenderFormDialog({ gender, onClose }: GenderFormDialogProps) {
  const { t } = useTranslate();
  const getFieldProps = useFieldProps();
  const titleId = useId();
  const [createGender] = useCreateGenderMutation();
  const [updateGender] = useUpdateGenderMutation();
  const isEdit = gender !== undefined;

  const { control, handleSubmit, formState, setError } = useForm({
    defaultValues: { title: gender?.title ?? '' },
    resolver: yupResolver(genderInputSchema),
  });
  const { isSubmitting, isDirty } = formState;

  const submit = handleSubmit(async (values: GenderInput) => {
    const result = isEdit
      ? await updateGender({ id: gender.id, body: values })
      : await createGender(values);

    if (isRtkApiError(result)) {
      if ('code' in result.error && result.error.code === CONFLICT) {
        setError('title', { message: 'gender-title-taken' });
        return;
      }

      toast.error(t('gender-save-failed'));
      return;
    }

    toast.success(
      t(isEdit ? 'gender-updated' : 'gender-created', {
        title: result.data.title,
      }),
    );
    onClose();
  });

  // Nothing closes the dialog mid-request, and a stray backdrop click
  // doesn't drop what was typed.
  const handleClose: DialogProps['onClose'] = (_event, reason) => {
    if (isSubmitting) return;
    if (reason === 'backdropClick' && isDirty) return;

    onClose();
  };

  return (
    <Dialog
      open
      maxWidth="xs"
      fullWidth
      onClose={handleClose}
      aria-labelledby={titleId}
      data-testid="gender-form-dialog"
    >
      <form
        // Leave checks to Yup so the messages stay translated.
        noValidate
        onSubmit={submit}
      >
        <DialogTitle id={titleId}>
          {t(isEdit ? 'gender-edit-title' : 'gender-create-title')}
        </DialogTitle>
        <DialogContent>
          <Controller
            control={control}
            name="title"
            render={(renderProps) => (
              <Input
                {...getFieldProps(renderProps)}
                placeholder={t('gender-title-placeholder')}
                readOnly={isSubmitting}
                required
                autoFocus
                autoComplete="off"
                data-testid="gender-title-input"
              />
            )}
          />
        </DialogContent>
        <DialogActions>
          {isEdit && (
            <GenderDeleteButton
              gender={gender}
              // The gender is gone, so its edit dialog closes too.
              onDeleted={onClose}
              disabled={isSubmitting}
            />
          )}
          <Button
            onClick={onClose}
            disabled={isSubmitting}
            data-testid="gender-form-cancel"
          >
            {t('action-cancel')}
          </Button>
          <Button
            type="submit"
            variant="contained"
            loading={isSubmitting}
            // Saving an untouched gender would change nothing.
            disabled={isEdit && !isDirty}
            data-testid="gender-form-submit"
          >
            {t(isEdit ? 'action-save' : 'action-create')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
