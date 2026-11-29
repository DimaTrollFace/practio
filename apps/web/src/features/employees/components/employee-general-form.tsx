import { Grid, Typography } from '@mui/material';
import type { ComponentProps } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { UnsavedChangesGuard } from '@/shared/components/unsaved-changes-guard';
import { useFieldProps } from '@/shared/hooks/use-field-props';
import { setServerErrors } from '@/shared/utils/set-server-errors';
import { useTranslate } from '@/shared/i18n';
import { useSourceRoles } from '@/entities/employee';
import { Input } from '@/shared/components/input';
import { Select } from '@/shared/components/select';
import type { EmployeeInput } from '../utils/employee-input';
import styles from './employee-general-form.module.scss';

/** Translation keys of server-side errors, per field. */
export type EmployeeFormErrors = Partial<Record<keyof EmployeeInput, string>>;

/** `isSaved: false` keeps the form dirty; `errors` are shown under their fields. */
export type EmployeeFormResult =
  | { isSaved: true }
  | { isSaved: false; errors?: EmployeeFormErrors };

export interface EmployeeGeneralFormProps
  extends Omit<ComponentProps<'form'>, 'onSubmit'> {
  onSubmit: (values: EmployeeInput) => Promise<EmployeeFormResult>;
  readOnly?: boolean;
  /** On edit: the email is fixed once the user is created. */
  isEmailReadOnly?: boolean;
}

// The General tab's fields, shared by create and edit.
// Render inside a `FormProvider`; the parent owns the form.
// `children` render after the fields, e.g. `EmployeeFormActions`. Buttons
// portaled outside the <form> need its `id` in their `form` attribute.
export function EmployeeGeneralForm({
  onSubmit,
  readOnly = false,
  isEmailReadOnly = false,
  children,
  ...rest
}: EmployeeGeneralFormProps) {
  const { t } = useTranslate();
  const getFieldProps = useFieldProps();
  const sourceRoles = useSourceRoles();

  const { control, handleSubmit, formState, reset, setError } =
    useFormContext<EmployeeInput>();
  const isLocked = readOnly || formState.isSubmitting;
  const isEmailLocked = isLocked || isEmailReadOnly;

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
      data-testid="employee-general-form"
      {...rest}
    >
      <UnsavedChangesGuard isBlocking={formState.isDirty && !readOnly} />
      <div className={styles.heading}>
        <Typography variant="h6" component="h2">
          {t('employee-form-section')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t('employee-form-hint')}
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
                autoComplete="off"
                data-testid="employee-first-name"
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
                autoComplete="off"
                data-testid="employee-last-name"
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="email"
            render={(renderProps) => (
              <Input
                {...getFieldProps(renderProps)}
                readOnly={isEmailLocked}
                disableClearable={isEmailReadOnly}
                required
                type="email"
                autoComplete="off"
                data-testid="employee-email"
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
                  // The generic role placeholder belongs to the list filter.
                  placeholder={t('employee-role-placeholder')}
                  options={sourceRoles.data}
                  readOnly={isLocked}
                  required
                  data-testid="employee-role"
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
