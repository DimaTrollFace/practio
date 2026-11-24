import type { components } from '@/shared/api';

// Some payloads (e.g. the calendar's schedules) carry no email.
type NamedUser = Pick<
  components['schemas']['UserListItemResponseDto'],
  'firstName' | 'lastName'
> & { email?: string };

// Falls back to the email while the account has no name, if there is one.
export function formatFullName(user: NamedUser): string {
  const name = [user.firstName, user.lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ');

  if (name) return name;

  return user.email || '';
}
