import type { CurrentUser } from '../types/session';

type NamedUser = Pick<CurrentUser, 'email' | 'firstName' | 'lastName'>;

// Falls back to the email while the account has no name.
export function formatFullName(user: NamedUser): string {
  const name = [user.firstName, user.lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ');

  return name || user.email;
}

// Up to two letters for the avatar: first and last name, else the email.
export function formatInitials(user: NamedUser): string {
  const parts = [user.firstName, user.lastName]
    .map((part) => part.trim())
    .filter(Boolean);
  const source = parts.length ? parts : [user.email];

  return source
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}
