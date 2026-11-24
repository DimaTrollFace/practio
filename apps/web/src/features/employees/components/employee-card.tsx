import { CalendarTodayOutlined, MailOutlined } from '@mui/icons-material';
import { Chip } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import {
  TemplateDate,
  TemplateEmail,
  TemplateUser,
} from '@/shared/components/templates';
import type { Employee } from '@/entities/employee';
import { EmployeeActions } from './employee-actions';
import styles from './employee-card.module.scss';

export interface EmployeeCardProps {
  employee: Employee;
}

// One employee as the mobile list shows it: who, then the details.
export function EmployeeCard({ employee }: EmployeeCardProps) {
  const { t } = useTranslate();

  return (
    <article className={styles.root} data-testid="employee-card">
      <div className={styles.header}>
        <div className={styles.person}>
          <TemplateUser name={employee.name} />
          <Chip
            size="small"
            label={t(`role-${employee.role}`)}
            className={styles.role}
            data-testid="employee-card-role"
          />
        </div>
        <EmployeeActions employee={employee} />
      </div>
      <dl className={styles.details}>
        <div className={styles.detail}>
          <dt className={styles.icon}>
            <MailOutlined
              fontSize="inherit"
              titleAccess={t('employees-column-email')}
            />
          </dt>
          <dd className={styles.value}>
            <TemplateEmail value={employee.email} />
          </dd>
        </div>
        <div className={styles.detail}>
          <dt className={styles.icon}>
            <CalendarTodayOutlined
              fontSize="inherit"
              titleAccess={t('employees-column-joined')}
            />
          </dt>
          <dd className={styles.value}>
            <TemplateDate value={employee.createdAt} />
          </dd>
        </div>
      </dl>
    </article>
  );
}
