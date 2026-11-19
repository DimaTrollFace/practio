import { Typography, type TypographyProps } from '@mui/material';
import clsx from 'clsx';
import { useFormatDate } from '@/shared/i18n';
import styles from './template-date.module.scss';

export type TemplateDateProps = Omit<
  TypographyProps<'time'>,
  'children' | 'component' | 'dateTime'
> & {
  /** A Date or an ISO date-time string. */
  value: Date | string;
  /** A date-fns format pattern; `PP` reads like "Mar 5, 2024". */
  pattern?: string;
};

/** A date as supporting, muted text. */
export function TemplateDate({
  value,
  pattern = 'PP',
  className,
  ...rest
}: TemplateDateProps) {
  const formatDate = useFormatDate();
  const date = new Date(value);

  return (
    <Typography
      {...rest}
      component="time"
      variant="body2"
      noWrap
      className={clsx(styles.root, className)}
      dateTime={date.toISOString()}
    >
      {formatDate(date, pattern)}
    </Typography>
  );
}
