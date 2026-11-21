import { Typography } from '@mui/material';
import clsx from 'clsx';
import type { Dayjs } from '@practio/dates';
import type { ComponentProps } from 'react';
import { useFormatDate } from '@/shared/i18n';
import styles from './base-working-slot-head.module.scss';

/** Any `div` props; they go to the root. */
type BaseWorkingSlotHeadProps = ComponentProps<'div'> & {
  date: Dayjs;
  /** Adds the day and month under the weekday. */
  showDate?: boolean;
};

/** A day column's heading: the weekday name over a primary line. */
export const BaseWorkingSlotHead = ({
  date,
  showDate = false,
  className,
  ...rest
}: BaseWorkingSlotHeadProps) => {
  const formatDate = useFormatDate();

  return (
    <div {...rest} className={clsx(styles.root, className)}>
      <Typography variant="h6">{formatDate(date, 'dddd')}</Typography>
      {showDate && (
        <Typography variant="body2" color="text.secondary">
          {formatDate(date, 'D MMM')}
        </Typography>
      )}
      <div className={styles.divider} />
    </div>
  );
};
