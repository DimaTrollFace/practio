// Settings of the one clinic this deployment serves.
export interface ClinicSettings {
  // IANA zone, e.g. 'Europe/Kyiv'. Working-slot times are wall-clock times
  // in this zone.
  timeZone: string;
  // Shown in the web app's <title> and meta tags.
  title: string;
  // The meta description; empty when not set.
  description: string;
  // When the calendar grid starts, `HH:mm` clinic wall-clock time.
  calendarStartTime: string;
  // When the calendar grid ends, `HH:mm`; exclusive, after the start.
  calendarEndTime: string;
  // Minutes per calendar row; one of CALENDAR_STEP_MINUTES.
  calendarStepMinutes: number;
  updatedAt: Date;
}

// Only the fields given are changed.
export type UpdateClinicSettingsInput = Partial<
  Omit<ClinicSettings, 'updatedAt'>
>;
