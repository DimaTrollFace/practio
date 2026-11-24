import { CakeOutlined, MailOutlined, PhoneOutlined } from '@mui/icons-material';
import { Chip } from '@mui/material';
import { useSourceGenders } from '@/features/genders';
import { useTranslate } from '@/shared/i18n';
import { TemplateEmail, TemplateUser } from '@/shared/components/templates';
import type { Patient } from '../types/patient';
import { PatientActions } from './patient-actions';
import { TemplateBirthDate } from './template-birth-date';
import styles from './patient-card.module.scss';

export interface PatientCardProps {
  patient: Patient;
}

// One patient as the mobile list shows it: who, then the known details.
export function PatientCard({ patient }: PatientCardProps) {
  const { t } = useTranslate();
  const { map: genders } = useSourceGenders();
  const genderTitle = patient.genderId
    ? genders[patient.genderId]?.title
    : undefined;

  return (
    <article className={styles.root} data-testid="patient-card">
      <div className={styles.header}>
        <div className={styles.person}>
          <TemplateUser name={patient.name} />
          {genderTitle ? (
            <Chip
              size="small"
              label={genderTitle}
              className={styles.gender}
              data-testid="patient-card-gender"
            />
          ) : null}
        </div>
        <PatientActions patient={patient} />
      </div>
      <dl className={styles.details}>
        {patient.phone ? (
          <div className={styles.detail}>
            <dt className={styles.icon}>
              <PhoneOutlined
                fontSize="inherit"
                titleAccess={t('patients-column-phone')}
              />
            </dt>
            <dd className={styles.value}>{patient.phone}</dd>
          </div>
        ) : null}
        {patient.email ? (
          <div className={styles.detail}>
            <dt className={styles.icon}>
              <MailOutlined
                fontSize="inherit"
                titleAccess={t('patients-column-email')}
              />
            </dt>
            <dd className={styles.value}>
              <TemplateEmail value={patient.email} />
            </dd>
          </div>
        ) : null}
        <div className={styles.detail}>
          <dt className={styles.icon}>
            <CakeOutlined
              fontSize="inherit"
              titleAccess={t('patients-column-date-of-birth')}
            />
          </dt>
          <dd className={styles.value}>
            <TemplateBirthDate value={patient.dateOfBirth} />
          </dd>
        </div>
      </dl>
    </article>
  );
}
