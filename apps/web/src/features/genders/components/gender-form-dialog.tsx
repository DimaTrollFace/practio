import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  type DialogProps,
  DialogTitle,
} from '@mui/material';
import { yupResolver } from '@hookform/resolvers/yup';
import { skipToken } from '@reduxjs/toolkit/query';
import { useId, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { isRtkApiError } from '@/shared/api';
import { useFieldProps } from '@/shared/hooks/use-field-props';
import { useTranslate } from '@/shared/i18n';
import { Input } from '@/shared/components/input';
import { ListResultError } from '@/shared/components/list-result';
import { Loading } from '@/shared/components/loading';
import { useGenderQuery } from '@/entities/gender';
import {
  useCreateGenderMutation,
  useUpdateGenderMutation,
} from '../api/genders-api';
import {
  genderFormDefaults,
  type GenderInput,
  genderInputSchema,
} from '../utils/gender-input';
import { GenderDeleteButton } from './gender-delete-button';
import styles from './gender-form-dialog.module.scss';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(genderInputSchema);

const CONFLICT = 409;

export interface GenderFormDialogProps {
  /** The gender to edit, loaded by the dialog; without it the dialog creates one. */
  genderId?: string;
  onClose: () => void;
}

// Create and edit in one dialog: a gender has a single field, so it needs no
// page. Mount it only while open, so each opening starts from fresh values.
export function GenderFormDialog({ genderId, onClose }: GenderFormDialogProps) {
  const { t } = useTranslate();
  const getFieldProps = useFieldProps();
  const titleId = useId();
  const [createGender] = useCreateGenderMutation();
  const [updateGender] = useUpdateGenderMutation();
  const isEdit = genderId !== undefined;
  const {
    data: gender,
    isLoading,
    isError,
    refetch,
  } = useGenderQuery(genderId ?? skipToken);

  // The loaded gender as form values; undefined until it arrives.
  const loadedValues = useMemo(() => {
    if (!gender) return undefined;

    // Drops the id and other fields the form doesn't hold; the API refuses them.
    return genderInputSchema.cast(gender, { stripUnknown: true });
  }, [gender]);

  const { control, handleSubmit, formState, setError } = useForm({
    defaultValues: genderFormDefaults,
    // Fills the form once the gender loads; a refetch keeps what was typed.
    values: loadedValues,
    resetOptions: { keepDirtyValues: true },
    resolver,
  });
  const { isSubmitting, isDirty } = formState;
  // Editing waits for the gender; a failed load leaves only Cancel.
  const isReady = !isEdit || gender !== undefined;
  const isErrorShown = isEdit && isError && !gender;

  const submit = handleSubmit(async (values: GenderInput) => {
    const result = isEdit
      ? await updateGender({ id: genderId, body: values })
      : await createGender(values);

    if (isRtkApiError(result)) {
      const isTitleTaken =
        'code' in result.error && result.error.code === CONFLICT;
      if (isTitleTaken) {
        setError('title', { message: 'gender-title-taken' });
        return;
      }

      toast.error(t('gender-save-failed'));
      return;
    }

    const successKey = isEdit ? 'gender-updated' : 'gender-created';
    toast.success(t(successKey, { title: result.data.title }));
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
        <DialogContent className={styles.content}>
          {isErrorShown ? (
            <ListResultError onRetry={refetch} />
          ) : (
            <Controller
              control={control}
              name="title"
              render={(renderProps) => (
                <Input
                  {...getFieldProps(renderProps)}
                  placeholder={t('gender-title-placeholder')}
                  readOnly={isSubmitting || !isReady}
                  required
                  autoFocus
                  autoComplete="off"
                  data-testid="gender-title-input"
                />
              )}
            />
          )}
          {isLoading && <Loading data-testid="gender-form-loading" />}
        </DialogContent>
        <DialogActions>
          {gender && (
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
            disabled={!isReady || (isEdit && !isDirty)}
            data-testid="gender-form-submit"
          >
            {t(isEdit ? 'action-save' : 'action-create')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
