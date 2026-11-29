import { Grid, Typography } from '@mui/material';
import type { ComponentProps } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useSourceRoles } from '@/entities/employee';
import { Input } from '@/shared/components/input';
import { Select } from '@/shared/components/select';
import { UnsavedChangesGuard } from '@/shared/components/unsaved-changes-guard';
import { useFieldProps } from '@/shared/hooks/use-field-props';
import { useTranslate } from '@/shared/i18n';
import { setServerErrors } from '@/shared/utils/set-server-errors';
import type { ProfileInput } from '../utils/profile-input';
import styles from './profile-general-form.module.scss';

/** Translation keys of server-side errors, per field. */
export type ProfileFormErrors = Partial<Record<keyof ProfileInput, string>>;

/** `isSaved: false` keeps the form dirty; `errors` are shown under their fields. */
export type ProfileFormResult =
  | { isSaved: true }
  | { isSaved: false; errors?: ProfileFormErrors };

export interface ProfileGeneralFormProps
  extends Omit<ComponentProps<'form'>, 'onSubmit'> {
  onSubmit: (values: ProfileInput) => Promise<ProfileFormResult>;
  /** Only a user with permissions:write may change their own role. */
  isRoleEditable: boolean;
}

// The General tab's fields. Render inside a `FormProvider`; the parent owns
// the form. `children` render after the fields. Buttons portaled outside the
// <form> need its `id` in their `form` attribute.
export function ProfileGeneralForm({
  onSubmit,
  isRoleEditable,
  children,
  ...rest
}: ProfileGeneralFormProps) {
  const { t } = useTranslate();
  const getFieldProps = useFieldProps();
  const sourceRoles = useSourceRoles();

  const { control, handleSubmit, formState, reset, setError } =
    useFormContext<ProfileInput>();
  const isLocked = formState.isSubmitting;

  const submit = handleSubmit(async (values) => {
    const result = await onSubmit(values);

    if (!result.isSaved) {
      setServerErrors(setError, result.errors);
      return;
    }

    // The saved values become the new baseline, so the form is clean again.
    reset(values);
  });

  return (
    <form
      className={styles.root}
      // Leave checks to Yup so the messages stay translated.
      noValidate
      onSubmit={submit}
      data-testid="profile-general-form"
      {...rest}
    >
      <UnsavedChangesGuard isBlocking={formState.isDirty} />
      <div className={styles.heading}>
        <Typography variant="h6" component="h2">
          {t('profile-form-section')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t('profile-form-hint')}
        </Typography>
      </div>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="firstName"
            render={(renderProps) => (
              <Input
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                required
                autoComplete="given-name"
                data-testid="profile-first-name"
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="lastName"
            render={(renderProps) => (
              <Input
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                required
                autoComplete="family-name"
                data-testid="profile-last-name"
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="email"
            render={(renderProps) => (
              // Fixed once the user is created: shown, never sent.
              <Input
                {...getFieldProps(renderProps)}
                readOnly
                disableClearable
                required
                type="email"
                autoComplete="email"
                data-testid="profile-email"
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="role"
            render={(renderProps) => {
              const { onChange, ...fieldProps } = getFieldProps(renderProps);

              return (
                <Select
                  {...fieldProps}
                  // Autocomplete calls onChange(event, value); the field wants the value.
                  onChange={(_event, value) => onChange(value)}
                  options={sourceRoles.data}
                  // Everyone has a role.
                  disableClearable
                  readOnly={isLocked}
                  disabled={!isRoleEditable}
                  required
                  data-testid="profile-role"
                />
              );
            }}
          />
        </Grid>
      </Grid>
      {children}
    </form>
  );
}
