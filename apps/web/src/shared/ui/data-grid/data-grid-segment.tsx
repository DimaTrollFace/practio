import { Box, BoxProps } from '@mui/material';
import clsx from 'clsx';
import styles from './data-grid-segment.module.scss';

export type DataGridSegmentProps = BoxProps & {
  /** Takes the container's free height; the child scrolls inside it. */
  fill?: boolean;
};

export const DataGridSegment = ({
  className,
  fill = false,
  ...rest
}: DataGridSegmentProps) => (
  <Box
    {...rest}
    className={clsx(styles.root, className)}
    data-fill={fill ? 'true' : undefined}
  />
);
