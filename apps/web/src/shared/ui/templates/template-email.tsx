import { Link } from '@mui/material';
import styles from './template-email.module.scss';

export type TemplateEmailProps = {
  value: string;
};

/** An email address that opens the mail app. */
export function TemplateEmail({ value }: TemplateEmailProps) {
  return (
    <Link
      href={`mailto:${value}`}
      variant="body2"
      underline="hover"
      noWrap
      className={styles.root}
    >
      {value}
    </Link>
  );
}
