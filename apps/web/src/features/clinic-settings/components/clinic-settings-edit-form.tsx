import { Button, Grid } from '@mui/material';
import { Permission } from '@practio/permissions';
import { useCallback, useId } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { isRtkApiError } from '@/shared/api';
import { useTranslate } from '@/shared/i18n';
import { useCheckPermission } from '@/entities/session';
import { InnerPageFooter } from '@/shared/components/inner-page';
import { Loading } from '@/shared/components/loading';
import {
  type ClinicSettings,
  useClinicSettingsQuery,
} from '@/entities/clinic-settings';
import { useUpdateClinicSettingsMutation } from '../api/clinic-settings-api';
import {
  type ClinicSettingsInput,
  clinicSettingsInputSchema,
} from '../utils/clinic-settings-input';
import { ClinicSettingsGeneralForm } from './clinic-settings-general-form';
import { ClinicSettingsLoadError } from './clinic-settings-load-error';
import styles from './clinic-settings-edit-form.module.scss';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(clinicSettingsInputSchema);

// Loads the settings itself, like every tab loads its own data.
export function ClinicSettingsEditForm() {
  // `data` stays while a save refetches, so the form doesn't remount.
  const { data: settings, isLoading, refetch } = useClinicSettingsQuery();

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <Loading data-testid="clinic-settings-loading" />
      </div>
    );
  }

  if (!settings) {
    return <ClinicSettingsLoadError onRetry={refetch} />;
  }

  return <ClinicSettingsEditFormLoaded settings={settings} />;
}

function ClinicSettingsEditFormLoaded({
  settings,
}: {
  settings: ClinicSettings;
}) {
  const { t } = useTranslate();
  const checkIsPermitted = useCheckPermission();
  const [updateClinicSettings] = useUpdateClinicSettingsMutation();
  // The footer renders outside the <form>; `form` links the submit button.
  const formId = useId();
  const readOnly = !checkIsPermitted(Permission.SettingsManage);

  // Read once on mount; later refetches don't reset what the user is editing.
  const form = useForm({
    // Keeps only the form's fields, trimmed like the schema expects.
    defaultValues: clinicSettingsInputSchema.cast(settings, {
      stripUnknown: true,
    }),
    resolver,
  });

  const onSubmit = useCallback(
    async (values: ClinicSettingsInput): Promise<boolean> => {
      const result = await updateClinicSettings(values);

      if (isRtkApiError(result)) {
        toast.error(t('clinic-settings-save-failed'));
        return false;
      }

      toast.success(t('clinic-settings-saved'));
      return true;
    },
    [t, updateClinicSettings],
  );

  // No previous page to go back to: Cancel drops the edits instead.
  const onCancel = useCallback(() => form.reset(), [form]);

  return (
    <FormProvider {...form}>
      <ClinicSettingsGeneralForm
        id={formId}
        onSubmit={onSubmit}
        readOnly={readOnly}
      >
        <InnerPageFooter>
          {/* `offset: 'auto'` pushes Cancel and Save to the right from sm up. */}
          <Grid container spacing={1.2} sx={{ width: '100%' }}>
            <Grid size={{ xs: 6, sm: 'auto' }} offset={{ sm: 'auto' }}>
              <Button
                fullWidth
                onClick={onCancel}
                variant="outlined"
                disabled={
                  !form.formState.isDirty || form.formState.isSubmitting
                }
                data-testid="clinic-settings-cancel"
              >
                {t('clinic-settings-cancel')}
              </Button>
            </Grid>
            <Grid size={{ xs: 6, sm: 'auto' }}>
              <Button
                fullWidth
                type="submit"
                form={formId}
                variant="contained"
                loading={form.formState.isSubmitting}
                disabled={readOnly}
                data-testid="clinic-settings-submit"
              >
                {t('clinic-settings-save-submit')}
              </Button>
            </Grid>
          </Grid>
        </InnerPageFooter>
      </ClinicSettingsGeneralForm>
    </FormProvider>
  );
}
