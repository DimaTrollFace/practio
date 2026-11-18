import { yupResolver } from '@hookform/resolvers/yup';
import { Button, Grid, Typography } from '@mui/material';
import { Controller, type Resolver, useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router';
import { useFieldProps } from '@/shared/form';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/router';
import { useSourceRoles } from '@/shared/sources';
import { Input, Select } from '@/shared/ui';
import {
  type EmployeeFormValues,
  type EmployeeInput,
  employeeInputSchema,
} from '../model/employee-input';
import { UnsavedChangesGuard } from './unsaved-changes-guard';
import styles from './employee-general-form.module.scss';

// yupResolver types the form values as the schema's output, but the form starts
// with no role (null) and Yup rejects that on submit.
const resolver = yupResolver(employeeInputSchema) as Resolver<
  EmployeeFormValues,
  unknown,
  EmployeeInput
>;

/** Translation keys of server-side errors, per field. */
export type EmployeeFormErrors = Partial<Record<keyof EmployeeInput, string>>;

/** `ok: false` keeps the form dirty; `errors` are shown under their fields. */
export type EmployeeFormResult =
  | { ok: true }
  | { ok: false; errors?: EmployeeFormErrors };

export interface EmployeeGeneralFormProps {
  defaultValues: EmployeeFormValues;
  onSubmit: (values: EmployeeInput) => Promise<EmployeeFormResult>;
  submitLabel: string;
  readOnly?: boolean;
}

// The General tab's fields, shared by create and edit.
export function EmployeeGeneralForm({
  defaultValues,
  onSubmit,
  submitLabel,
  readOnly = false,
}: EmployeeGeneralFormProps) {
  const { t } = useTranslate();
  const getFieldProps = useFieldProps();
  const sourceRoles = useSourceRoles();

  const { control, handleSubmit, formState, reset, setError } = useForm<
    EmployeeFormValues,
    unknown,
    EmployeeInput
  >({
    defaultValues,
    resolver,
  });
  const isLocked = readOnly || formState.isSubmitting;

  const submit = handleSubmit(async (values) => {
    const result = await onSubmit(values);

    if (!result.ok) {
      Object.entries(result.errors ?? {}).forEach(([field, message]) =>
        setError(field as keyof EmployeeInput, { type: 'server', message }),
      );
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
    >
      <UnsavedChangesGuard when={formState.isDirty && !readOnly} />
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
                readOnly={isLocked}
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
      {readOnly ? null : (
        <div className={styles.actions}>
          <Button
            component={RouterLink}
            to={routes.employees.$buildPath({})}
            variant="outlined"
            data-testid="employee-cancel"
          >
            {t('employee-cancel')}
          </Button>
          <Button
            type="submit"
            variant="contained"
            loading={formState.isSubmitting}
            data-testid="employee-submit"
          >
            {submitLabel}
          </Button>
        </div>
      )}
    </form>
  );
}
