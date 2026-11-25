import { Grid, Typography } from '@mui/material';
import { CALENDAR_STEP_MINUTES } from '@practio/dates';
import { type ComponentProps, useMemo } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { UnsavedChangesGuard } from '@/shared/components/unsaved-changes-guard';
import { useFieldProps } from '@/shared/hooks/use-field-props';
import { useTranslate } from '@/shared/i18n';
import { useSourceTimezones } from '@/shared/hooks/use-source-timezones';
import { Input } from '@/shared/components/input';
import { Select } from '@/shared/components/select';
import { TimePicker } from '@/shared/components/time-picker';
import type { ClinicSettingsInput } from '../utils/clinic-settings-input';
import styles from './clinic-settings-general-form.module.scss';

export interface ClinicSettingsGeneralFormProps
  extends Omit<ComponentProps<'form'>, 'onSubmit'> {
  /** Resolves `true` when saved; `false` keeps the form dirty. */
  onSubmit: (values: ClinicSettingsInput) => Promise<boolean>;
  readOnly?: boolean;
}

// The General tab's fields. Render inside a `FormProvider`; the parent owns
// the form. `children` render after the fields. Buttons portaled outside the
// <form> need its `id` in their `form` attribute.
export function ClinicSettingsGeneralForm({
  onSubmit,
  readOnly = false,
  children,
  ...rest
}: ClinicSettingsGeneralFormProps) {
  const { t } = useTranslate();
  const getFieldProps = useFieldProps();
  const sourceTimezones = useSourceTimezones();
  const calendarStepOptions = useMemo(
    () =>
      CALENDAR_STEP_MINUTES.map((minutes) => ({
        id: minutes,
        title: t('appointment-duration-minutes', { count: minutes }),
      })),
    [t],
  );

  const { control, handleSubmit, formState, reset } =
    useFormContext<ClinicSettingsInput>();
  const isLocked = readOnly || formState.isSubmitting;

  const submit = handleSubmit(async (values) => {
    const isSaved = await onSubmit(values);
    if (isSaved) {
      // The saved values become the new baseline, so the form is clean again.
      reset(values);
    }
  });

  return (
    <form
      className={styles.root}
      // Leave checks to Yup so the messages stay translated.
      noValidate
      onSubmit={submit}
      data-testid="clinic-settings-general-form"
      {...rest}
    >
      <UnsavedChangesGuard isBlocking={formState.isDirty && !readOnly} />
      <div className={styles.heading}>
        <Typography variant="h6" component="h2">
          {t('clinic-settings-form-section')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t('clinic-settings-form-hint')}
        </Typography>
      </div>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="title"
            render={(renderProps) => (
              <Input
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                required
                autoComplete="off"
                data-testid="clinic-settings-title-input"
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Controller
            control={control}
            name="timeZone"
            render={(renderProps) => {
              const { onChange, ...fieldProps } = getFieldProps(renderProps);

              return (
                <Select
                  {...fieldProps}
                  // Autocomplete calls onChange(event, value); the field wants the value.
                  onChange={(_event, value) => onChange(value)}
                  options={sourceTimezones.data}
                  // The clinic always has a time zone.
                  disableClearable
                  readOnly={isLocked}
                  required
                  data-testid="clinic-settings-time-zone"
                />
              );
            }}
          />
        </Grid>
        <Grid size={12}>
          <Controller
            control={control}
            name="description"
            render={(renderProps) => (
              <Input
                {...getFieldProps(renderProps)}
                readOnly={isLocked}
                multiline
                minRows={3}
                autoComplete="off"
                data-testid="clinic-settings-description"
              />
            )}
          />
        </Grid>
      </Grid>
      <div className={styles.heading}>
        <Typography variant="h6" component="h2">
          {t('clinic-settings-calendar-section')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t('clinic-settings-calendar-hint')}
        </Typography>
      </div>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Controller
            control={control}
            name="calendarStartTime"
            render={(renderProps) => {
              const { ref, placeholder, ...fieldProps } =
                getFieldProps(renderProps);

              return (
                <TimePicker
                  {...fieldProps}
                  // RHF focuses the first invalid field through this ref.
                  inputRef={ref}
                  readOnly={isLocked}
                  required
                  data-testid="clinic-settings-calendar-start-time"
                />
              );
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Controller
            control={control}
            name="calendarEndTime"
            render={(renderProps) => {
              const { ref, placeholder, ...fieldProps } =
                getFieldProps(renderProps);

              return (
                <TimePicker
                  {...fieldProps}
                  inputRef={ref}
                  readOnly={isLocked}
                  required
                  data-testid="clinic-settings-calendar-end-time"
                />
              );
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Controller
            control={control}
            name="calendarStepMinutes"
            render={(renderProps) => {
              const { onChange, ...fieldProps } = getFieldProps(renderProps);

              return (
                <Select
                  {...fieldProps}
                  onChange={(_event, value) => onChange(value)}
                  options={calendarStepOptions}
                  disableClearable
                  readOnly={isLocked}
                  required
                  data-testid="clinic-settings-calendar-step"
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
