import type { ReactNode } from 'react';
import { useClinicSettingsQuery } from '@/entities/clinic-settings';

// Shown while the settings load or when they fail to load.
const DEFAULT_TITLE = 'Practio';

interface MetadataProviderProps {
  children: ReactNode;
}

// Renders the page title and description from the clinic settings. The
// settings endpoint is public, so this also works on the login page.
export function MetadataProvider({ children }: MetadataProviderProps) {
  const { data: settings } = useClinicSettingsQuery();
  const title = settings?.title || DEFAULT_TITLE;
  const description = settings?.description;

  return (
    <>
      <title>{title}</title>
      {description ? <meta name="description" content={description} /> : null}
      {children}
    </>
  );
}
