import { Box, BoxProps } from '@mui/material';
import clsx from 'clsx';
import styles from './data-grid-segment.module.scss';

export type DataGridSegmentProps = BoxProps & {
  /** Takes the container's free height; the child scrolls inside it. */
  isFilling?: boolean;
};

export const DataGridSegment = ({
  className,
  isFilling = false,
  ...rest
}: DataGridSegmentProps) => {
  const fillAttribute = isFilling ? 'true' : undefined;

  return (
    <Box
      {...rest}
      sx={{ padding: '1.6rem', ...rest.sx }}
      className={clsx(styles.root, className)}
      data-fill={fillAttribute}
    />
  );
};
