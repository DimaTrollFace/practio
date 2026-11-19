import { Typography } from '@mui/material';
import clsx from 'clsx';
import type { ComponentProps, ReactNode } from 'react';
import styles from './page-state.module.scss';

// `title` is a node here, not the HTML tooltip attribute.
export type PageStateProps = Omit<
  ComponentProps<'div'>,
  'title' | 'children'
> & {
  /** An outlined icon; shown in a tinted tile. */
  icon: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Usually one button: back for a dead end, retry for a failure. */
  action?: ReactNode;
};

// A calm, centered state for a page or tab with nothing to show: not found,
// failed to load, empty. Grows to fill a flex column, e.g. InnerPage's body.
export function PageState({
  icon,
  title,
  description,
  action,
  className,
  ...rest
}: PageStateProps) {
  return (
    <div {...rest} className={clsx(styles.root, className)}>
      <div className={styles.icon}>{icon}</div>
      <div className={styles.text}>
        <Typography variant="h6" component="h2">
          {title}
        </Typography>
        {description ? (
          <Typography
            className={styles.description}
            variant="body2"
            color="text.secondary"
          >
            {description}
          </Typography>
        ) : null}
      </div>
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
