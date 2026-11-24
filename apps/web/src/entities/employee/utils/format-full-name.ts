import type { components } from '@/shared/api';

type NamedUser = Pick<
  components['schemas']['UserListItemResponseDto'],
  'email' | 'firstName' | 'lastName'
>;

// Falls back to the email while the account has no name.
export function formatFullName(user: NamedUser): string {
  const name = [user.firstName, user.lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ');

  return name || user.email;
}
