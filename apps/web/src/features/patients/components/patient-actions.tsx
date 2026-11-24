import { EditOutlined } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import type { Patient } from '@/entities/patient';
import { PatientDeleteButton } from './patient-delete-button';
import styles from './patient-actions.module.scss';

export interface PatientActionsProps {
  patient: Patient;
}

export function PatientActions({ patient }: PatientActionsProps) {
  const { t } = useTranslate();

  return (
    <div className={styles.root}>
      <IconButton
        size="small"
        className={styles.button}
        component={RouterLink}
        to={routes.patients.detail.general.$buildPath({
          params: { id: patient.id },
        })}
        aria-label={t('patients-action-edit', { name: patient.name })}
        data-testid="patient-edit"
      >
        <EditOutlined fontSize="small" />
      </IconButton>
      <PatientDeleteButton patient={patient} />
    </div>
  );
}
