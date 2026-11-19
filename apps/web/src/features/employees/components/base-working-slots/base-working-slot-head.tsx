import { Typography } from '@mui/material';
import clsx from 'clsx';
import type { ComponentProps } from 'react';
import { useFormatDate } from '@/shared/i18n';
import styles from './base-working-slot-head.module.scss';

/** Any `div` props; they go to the root. */
type BaseWorkingSlotHeadProps = ComponentProps<'div'> & {
  date: Date;
};

/** A day column's heading: the weekday name over a primary line. */
export const BaseWorkingSlotHead = ({
  date,
  className,
  ...rest
}: BaseWorkingSlotHeadProps) => {
  const formatDate = useFormatDate();

  return (
    <div {...rest} className={clsx(styles.root, className)}>
      <Typography variant="h6">{formatDate(date, 'EEEE')}</Typography>
      <div className={styles.divider} />
    </div>
  );
};
