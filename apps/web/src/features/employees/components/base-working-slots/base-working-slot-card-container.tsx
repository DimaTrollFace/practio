import { Paper, type PaperProps } from '@mui/material';
import clsx from 'clsx';
import styles from './base-working-slot-card-container.module.scss';

/** Any `Paper` props. */
export type BaseWorkingSlotCardContainerProps = PaperProps & {
  /** Keeps the primary border on, as while the slot is being edited. */
  isHighlighted?: boolean;
};

export const BaseWorkingSlotCardContainer = ({
  className,
  isHighlighted = false,
  ...rest
}: BaseWorkingSlotCardContainerProps) => {
  return (
    <Paper
      {...rest}
      className={clsx(
        styles.root,
        isHighlighted && styles.highlighted,
        className,
      )}
    />
  );
};
