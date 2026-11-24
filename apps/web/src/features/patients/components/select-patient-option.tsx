import { Typography } from '@mui/material';
import clsx from 'clsx';
import type { HTMLAttributes, Key } from 'react';
import type { PatientSource } from '../types/patient';
import styles from './select-patient-option.module.scss';
import { TemplateBirthDate } from './template-birth-date';

export type SelectPatientOptionProps = HTMLAttributes<HTMLLIElement> & {
  key: Key;
};

/**
 * A patient in the select's list: the name, then the date of birth and phone
 * when known. `data-option` carries the id, as in `Select`'s default option.
 */
export function renderSelectPatientOption(
  { key, className, ...props }: SelectPatientOptionProps,
  patient: PatientSource,
) {
  return (
    <li
      key={key}
      {...props}
      className={clsx(styles.root, className)}
      data-option={patient.id}
    >
      <Typography component="span" variant="body1">
        {patient.name}
      </Typography>
      {(patient.dateOfBirth || patient.phone) && (
        <span className={styles.details}>
          {patient.dateOfBirth && (
            <TemplateBirthDate value={patient.dateOfBirth} />
          )}
          {patient.phone && (
            <Typography component="span" variant="body2" color="text.secondary">
              {patient.phone}
            </Typography>
          )}
        </span>
      )}
    </li>
  );
}
