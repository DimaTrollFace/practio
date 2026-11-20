import { Outlet } from 'react-router';
import { ClinicSettingsShell } from '../components/clinic-settings-shell';

// The frame of the clinic settings. Each tab loads its own data and shows its
// own loading and error states.
export function ClinicSettingsLayout() {
  return (
    <ClinicSettingsShell>
      <Outlet />
    </ClinicSettingsShell>
  );
}
