import { useTranslate } from '@/shared/i18n';
import type { EmployeeStatus as Status } from '../types/employee';
import styles from './employee-status.module.scss';

export interface EmployeeStatusProps {
  status: Status;
}

export function EmployeeStatus({ status }: EmployeeStatusProps) {
  const { t } = useTranslate();

  return (
    <span className={styles.root} data-status={status}>
      {t(`employees-status-${status}`)}
    </span>
  );
}
