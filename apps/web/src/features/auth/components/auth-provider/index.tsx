import { useCurrentUserQuery } from '../../api/session';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { isUninitialized } = useCurrentUserQuery();

  return isUninitialized ? null : children;
}
