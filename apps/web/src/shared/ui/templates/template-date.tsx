import { Typography } from '@mui/material';
import { format } from 'date-fns';
import styles from './template-date.module.scss';

export type TemplateDateProps = {
  /** A Date or an ISO date-time string. */
  value: Date | string;
  /** A date-fns format pattern; `PP` reads like "Mar 5, 2024". */
  pattern?: string;
};

/** A date as supporting, muted text. */
export function TemplateDate({ value, pattern = 'PP' }: TemplateDateProps) {
  const date = new Date(value);

  return (
    <Typography
      component="time"
      variant="body2"
      noWrap
      className={styles.root}
      dateTime={date.toISOString()}
    >
      {format(date, pattern)}
    </Typography>
  );
}
