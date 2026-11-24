import { DeleteOutlined } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { usePatientDelete } from '../hooks/use-patient-delete';
import type { Patient } from '@/entities/patient';
import styles from './patient-delete-button.module.scss';

export interface PatientDeleteButtonProps {
  patient: Patient;
}

// The list row's delete: an icon button, disabled when deleting isn't allowed.
export function PatientDeleteButton({ patient }: PatientDeleteButtonProps) {
  const { t } = useTranslate();
  const { isDeleteAllowed, onDelete, dialog } = usePatientDelete({ patient });

  return (
    <>
      <IconButton
        size="small"
        className={styles.root}
        aria-label={t('patients-action-delete', { name: patient.name })}
        data-testid="patient-delete"
        disabled={!isDeleteAllowed}
        onClick={onDelete}
      >
        <DeleteOutlined fontSize="small" />
      </IconButton>
      {dialog}
    </>
  );
}
