import { Outlet } from 'react-router';
import { ProfileShell } from '@/features/profile';

// The frame of the profile. Each tab loads its own data and shows its own
// loading and error states.
export function ProfileLayout() {
  return (
    <ProfileShell>
      <Outlet />
    </ProfileShell>
  );
}
