import { Grid, Typography } from '@mui/material';
import type { ComponentProps } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useSourceGenders } from '@/entities/gender';
import { UnsavedChangesGuard } from '@/shared/components/unsaved-changes-guard';
import { useFieldProps } from '@/shared/hooks/use-field-props';
import { setServerErrors } from '@/shared/utils/set-server-errors';
import { useTranslate } from '@/shared/i18n';
import { DatePicker } from '@/shared/components/date-picker';
import { Input } from '@/shared/components/input';
import { Select } from '@/shared/components/select';
import type { PatientInput } from '../utils/patient-input';
import type { PatientFormErrors } from '../utils/patient-server-errors';
import styles from './patient-general-form.module.scss';

/** `isSaved: false` keeps the form dirty; `errors` are shown under their fields. */
export type PatientFormResult =
  | { isSaved: true }
  | { isSaved: false; errors?: PatientFormErrors };

export interface PatientGeneralFormProps
  extends Omit<ComponentProps<'form'>, 'onSubmit'> {
  onSubmit: (values: PatientInput) => Promise<PatientFormResult>;
  readOnly?: boolean;
}

// The General tab's fields, shared by create and edit.
// Render inside a `FormProvider`; the parent owns the form.
// `children` render after the fields, e.g. the footer buttons. Buttons
// portaled outside the <form> need its `id` in their `form` attribute.
export function PatientGeneralForm({
  onSubmit,
  readOnly = false,
  children,
  ...rest
}: PatientGeneralFormProps) {
  const { t } = useTranslate();
  const getFieldProps = useFieldProps();
  // Genders already have the { id, title } shape the select reads.
  const { data: genders, isLoading: isGendersLoading } = useSourceGenders();

  const { control, handleSubmit, formState, reset, setError } =
    useFormContext<PatientInput>();
  const isLocked = readOnly || formState.isSubmitting;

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
      data-testid="patient-general-form"
      {...rest}
    >
      <UnsavedChangesGuard isBlocking={formState.isDirty && !readOnly} />
      <div className={styles.heading}>
        <Typography variant="h6" component="h2">
          {t('patient-form-section')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t('patient-form-hint')}
        </Typography>
      </div>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Controller
            control={control}
            name="lastName"
            render={(renderProps) => (
              <Input
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                required
                autoComplete="off"
                data-testid="patient-last-name"
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Controller
            control={control}
            name="firstName"
            render={(renderProps) => (
              <Input
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                required
                autoComplete="off"
                data-testid="patient-first-name"
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Controller
            control={control}
            name="middleName"
            render={(renderProps) => (
              <Input
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                autoComplete="off"
                data-testid="patient-middle-name"
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="dateOfBirth"
            render={(renderProps) => {
              const { ref, onChange, placeholder, disabled, ...fieldProps } =
                getFieldProps(renderProps);

              return (
                <DatePicker
                  {...fieldProps}
                  // The picker passes (value, context); the field wants the value.
                  onChange={(value) => onChange(value)}
                  // RHF focuses the first invalid field through this ref.
                  inputRef={ref}
                  disabled={disabled}
                  readOnly={isLocked}
                  disableFuture
                  // A birth date is usually years back: start from the year.
                  openTo="year"
                  views={['year', 'month', 'day']}
                  data-testid="patient-date-of-birth"
                />
              );
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="genderId"
            render={(renderProps) => {
              const { onChange, ...fieldProps } = getFieldProps(renderProps);

              return (
                <Select
                  {...fieldProps}
                  // Autocomplete calls onChange(event, value); the field wants the value.
                  onChange={(_event, value) => onChange(value)}
                  options={genders}
                  loading={isGendersLoading}
                  readOnly={isLocked}
                  data-testid="patient-gender"
                />
              );
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="phone"
            render={(renderProps) => (
              <Input
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                type="tel"
                autoComplete="off"
                data-testid="patient-phone"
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
                readOnly={isLocked}
                type="email"
                autoComplete="off"
                data-testid="patient-email"
              />
            )}
          />
        </Grid>
        <Grid size={12}>
          <Controller
            control={control}
            name="address"
            render={(renderProps) => (
              <Input
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                autoComplete="off"
                data-testid="patient-address"
              />
            )}
          />
        </Grid>
        <Grid size={12}>
          <Controller
            control={control}
            name="notes"
            render={(renderProps) => (
              <Input
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                multiline
                minRows={3}
                data-testid="patient-notes"
              />
            )}
          />
        </Grid>
      </Grid>
      {children}
    </form>
  );
}
