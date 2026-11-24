import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useTypedParams } from 'react-router-typesafe-routes';
import { PatientEditForm } from '@/features/patients';
import { LEAVE_WITHOUT_ASKING } from '@/shared/components/unsaved-changes-guard';
import { routes } from '@/shared/config/routes';
import { useGoBack } from '@/shared/hooks/use-go-back';

export function PatientGeneralTab() {
  const { id } = useTypedParams(routes.patients.detail);
  const navigate = useNavigate();
  const goBack = useGoBack(routes.patients.$buildPath({}));

  // The patient is gone: back to the list, past any unsaved edits.
  const leaveDeleted = useCallback(
    () =>
      navigate(routes.patients.$buildPath({}), {
        replace: true,
        state: LEAVE_WITHOUT_ASKING,
      }),
    [navigate],
  );

  return (
    <PatientEditForm
      patientId={id}
      onCancel={goBack}
      onDeleted={leaveDeleted}
    />
  );
}
