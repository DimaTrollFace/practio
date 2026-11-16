import { Box, BoxProps } from '@mui/material';
import clsx from 'clsx';
import styles from './data-grid-container.module.scss';

export type DataGridContainerProps = BoxProps;

export const DataGridContainer = ({
  className,
  ...rest
}: DataGridContainerProps) => (
  <Box {...rest} className={clsx(styles.root, className)} />
);
