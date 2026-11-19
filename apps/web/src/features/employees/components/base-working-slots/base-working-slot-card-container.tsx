import { Paper, type PaperProps } from '@mui/material';
import clsx from 'clsx';
import styles from './base-working-slot-card-container.module.scss';

/** Any `Paper` props. */
export type BaseWorkingSlotCardContainerProps = PaperProps & {
  /** Keeps the primary border on, as while the slot is being edited. */
  highlighted?: boolean;
};

export const BaseWorkingSlotCardContainer = ({
  className,
  highlighted = false,
  ...rest
}: BaseWorkingSlotCardContainerProps) => {
  return (
    <Paper
      {...rest}
      className={clsx(
        styles.root,
        highlighted && styles.highlighted,
        className,
      )}
    />
  );
};
