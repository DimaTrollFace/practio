import { Button, Grid } from '@mui/material';
import { useCallback, useId } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { isRtkApiError } from '@/shared/api';
import { LEAVE_WITHOUT_ASKING } from '@/shared/components/unsaved-changes-guard';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useGoBack } from '@/shared/hooks/use-go-back';
import { InnerPageFooter } from '@/shared/components/inner-page';
import { useCreatePatientMutation } from '../api/patients';
import {
  PatientGeneralForm,
  type PatientFormResult,
} from '../components/patient-general-form';
import { PatientShell } from '../components/patient-shell';
import {
  type PatientInput,
  patientFormDefaults,
  patientInputSchema,
  toPatientBody,
} from '../model/patient-input';
import { toPatientFormErrors } from '../model/patient-server-errors';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(patientInputSchema);

export function PatientCreatePage() {
  const { t } = useTranslate();
  const navigate = useNavigate();
  const [createPatient] = useCreatePatientMutation();
  // The footer renders outside the <form>; `form` links the submit button.
  const formId = useId();
  const goBack = useGoBack(routes.patients.$buildPath({}));
  const form = useForm({
    defaultValues: patientFormDefaults,
    resolver,
  });

  const onSubmit = useCallback(
    async (values: PatientInput): Promise<PatientFormResult> => {
      const result = await createPatient(toPatientBody(values));

      if (isRtkApiError(result)) {
        // A field error shows under its field; anything else gets a toast.
        const errors = toPatientFormErrors(result.error);
        if (!errors) toast.error(t('patient-create-failed'));
        return { ok: false, errors };
      }

      toast.success(t('patient-created'));

      // Replace: Back from the new patient goes to the list, not to an empty form.
      navigate(
        routes.patients.detail.general.$buildPath({
          params: { id: result.data.id },
        }),
        { replace: true, state: LEAVE_WITHOUT_ASKING },
      );
      return { ok: true };
    },
    [createPatient, navigate, t],
  );

  return (
    <PatientShell title={t('patient-create-title')}>
      <FormProvider {...form}>
        <PatientGeneralForm id={formId} onSubmit={onSubmit}>
          <InnerPageFooter>
            <Grid container spacing={1.2} sx={{ width: '100%' }}>
              {/* From sm up, `offset: 'auto'` pushes both buttons to the right. */}
              <Grid size={{ xs: 6, sm: 'auto' }} offset={{ sm: 'auto' }}>
                <Button
                  fullWidth
                  onClick={goBack}
                  variant="outlined"
                  data-testid="patient-cancel"
                >
                  {t('patient-cancel')}
                </Button>
              </Grid>
              <Grid size={{ xs: 6, sm: 'auto' }}>
                <Button
                  fullWidth
                  type="submit"
                  form={formId}
                  variant="contained"
                  loading={form.formState.isSubmitting}
                  data-testid="patient-submit"
                >
                  {t('patient-create-submit')}
                </Button>
              </Grid>
            </Grid>
          </InnerPageFooter>
        </PatientGeneralForm>
      </FormProvider>
    </PatientShell>
  );
}
