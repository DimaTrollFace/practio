import { Link, type LinkProps } from '@mui/material';
import clsx from 'clsx';
import styles from './template-email.module.scss';

export type TemplateEmailProps = Omit<LinkProps, 'href' | 'children'> & {
  value: string;
};

/** An email address that opens the mail app. */
export function TemplateEmail({
  value,
  className,
  ...rest
}: TemplateEmailProps) {
  return (
    <Link
      variant="body2"
      underline="hover"
      {...rest}
      href={`mailto:${value}`}
      noWrap
      className={clsx(styles.root, className)}
    >
      {value}
    </Link>
  );
}
