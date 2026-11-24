import { Permission } from '@practio/permissions';
import type { ReactNode } from 'react';
import { toast } from 'react-toastify';
import { isRtkApiError } from '@/shared/api';
import { useTranslate } from '@/shared/i18n';
import { useCheckPermission } from '@/entities/session';
import { DialogConfirm } from '@/shared/components/confirm-dialog';
import { useOpen } from '@/shared/hooks/use-open';
import { useDeletePatientMutation } from '../api/patients-api';
import type { Patient } from '@/entities/patient';

export interface UsePatientDeleteOptions {
  patient: Pick<Patient, 'id' | 'name'>;
  /** Runs after a successful delete, e.g. to leave the patient's page. */
  onDeleted?: () => void;
}

export interface UsePatientDeleteResult {
  /** False without the permission. */
  isDeleteAllowed: boolean;
  /** Asks for confirmation; the delete runs on agree. */
  onDelete: () => void;
  /** The confirmation dialog; render it next to the button. */
  dialog: ReactNode;
}

// The delete flow without the button, so each place picks its own button.
// The dialog stays open with a progress bar until the request settles.
export function usePatientDelete({
  patient,
  onDeleted,
}: UsePatientDeleteOptions): UsePatientDeleteResult {
  const { t } = useTranslate();
  const checkIsPermitted = useCheckPermission();
  const { isOpen, onOpen, onClose } = useOpen();
  const [deletePatient, { isLoading }] = useDeletePatientMutation();

  const isDeleteAllowed = checkIsPermitted(Permission.PatientsWrite);

  const handleAgree = async () => {
    const result = await deletePatient(patient.id);
    onClose();

    if (isRtkApiError(result)) {
      toast.error(t('patient-delete-failed'));
      return;
    }

    toast.success(t('patient-deleted', { name: patient.name }));
    onDeleted?.();
  };

  const dialog = isOpen ? (
    <DialogConfirm
      title={t('patient-delete-title')}
      isLoading={isLoading}
      onAgree={handleAgree}
      onDecline={onClose}
      ButtonAgreeProps={{ color: 'error', children: t('action-delete') }}
    >
      {t('patient-delete-message', { name: patient.name })}
    </DialogConfirm>
  ) : null;

  return { isDeleteAllowed, onDelete: onOpen, dialog };
}
