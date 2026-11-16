import { Paper, PaperProps } from '@mui/material';
import clsx from 'clsx';
import styles from './data-grid-container.module.scss';

export type DataGridContainerProps = PaperProps;

export const DataGridContainer = ({
  className,
  ...rest
}: DataGridContainerProps) => (
  <Paper {...rest} className={clsx(styles.root, className)} />
);
