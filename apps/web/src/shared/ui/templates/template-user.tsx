import { Avatar, Typography } from '@mui/material';
import clsx from 'clsx';
import type { ComponentProps } from 'react';
import styles from './template-user.module.scss';

export type TemplateUserProps = Omit<ComponentProps<'span'>, 'children'> & {
  name: string;
  /** Extra classes for the parts, e.g. to hide the name on small screens. */
  classes?: { root?: string; name?: string };
};

// Up to two letters: the first and last word of the name.
export function toInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const source = words.length > 1 ? [words[0], words.at(-1) ?? ''] : words;

  return source
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();
}

// The same name always gets the same hue, so a person keeps their colour
// across lists. Saturation and lightness are fixed so white text stays legible.
export function toAvatarColor(name: string): string {
  let hash = 0;
  for (const char of name.trim().toLowerCase()) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  const hue = Math.abs(hash) % 360;

  return `hsl(${hue} 55% 42%)`;
}

/** A person as a list shows them: coloured initials avatar and name. */
export function TemplateUser({
  name,
  classes,
  className,
  ...rest
}: TemplateUserProps) {
  return (
    <span {...rest} className={clsx(styles.root, classes?.root, className)}>
      <Avatar
        aria-hidden
        className={styles.avatar}
        style={{ backgroundColor: toAvatarColor(name) }}
      >
        {toInitials(name)}
      </Avatar>
      <Typography
        component="span"
        variant="body2"
        noWrap
        className={clsx(styles.name, classes?.name)}
        data-testid="template-user-name"
      >
        {name}
      </Typography>
    </span>
  );
}
