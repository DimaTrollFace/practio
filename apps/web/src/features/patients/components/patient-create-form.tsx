import { Button, Grid } from '@mui/material';
import { useCallback, useId } from 'react';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import type { Patient } from '@/entities/patient';
import { isRtkApiError } from '@/shared/api';
import { InnerPageFooter } from '@/shared/components/inner-page';
import { useTranslate } from '@/shared/i18n';
import { useCreatePatientMutation } from '../api/patients-api';
import {
  patientFormDefaults,
  type PatientInput,
  patientInputSchema,
  toPatientBody,
} from '../utils/patient-input';
import { toPatientFormErrors } from '../utils/patient-server-errors';
import {
  PatientGeneralForm,
  type PatientFormResult,
} from './patient-general-form';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(patientInputSchema);

export interface PatientCreateFormProps {
  /** After the patient is saved; the page decides where to go next. */
  onCreated: (patient: Patient) => void;
  onCancel: () => void;
}

export function PatientCreateForm({
  onCreated,
  onCancel,
}: PatientCreateFormProps) {
  const { t } = useTranslate();
  const [createPatient] = useCreatePatientMutation();
  // The footer renders outside the <form>; `form` links the submit button.
  const formId = useId();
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
        if (errors) return { isSaved: false, errors };

        toast.error(t('patient-create-failed'));
        return { isSaved: false };
      }

      toast.success(t('patient-created'));
      onCreated(result.data);
      return { isSaved: true };
    },
    [createPatient, onCreated, t],
  );

  return (
    <FormProvider {...form}>
      <PatientGeneralForm id={formId} onSubmit={onSubmit}>
        <InnerPageFooter>
          <Grid container spacing={1.2} sx={{ width: '100%' }}>
            {/* From sm up, `offset: 'auto'` pushes both buttons to the right. */}
            <Grid size={{ xs: 6, sm: 'auto' }} offset={{ sm: 'auto' }}>
              <Button
                fullWidth
                onClick={onCancel}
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
  );
}
