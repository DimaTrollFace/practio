// Settings of the one clinic this deployment serves.
export interface ClinicSettings {
  // IANA zone, e.g. 'Europe/Kyiv'. Working-slot times are wall-clock times
  // in this zone.
  timeZone: string;
  // Shown in the web app's <title> and meta tags.
  title: string;
  // The meta description; empty when not set.
  description: string;
  updatedAt: Date;
}

// Only the fields given are changed.
export type UpdateClinicSettingsInput = Partial<
  Omit<ClinicSettings, 'updatedAt'>
>;
