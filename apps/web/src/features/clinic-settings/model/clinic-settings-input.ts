import { type InferType, object, string } from 'yup';
import { TIME_ZONES } from '@/shared/hooks/use-source-timezones';

// The same limits as the API's UpdateClinicSettingsRequestDto.
export const clinicSettingsInputSchema = object({
  title: string().default('').trim().max(100).required(),
  description: string().default('').trim().max(300),
  timeZone: string().default('').oneOf(TIME_ZONES).required(),
});

/** What the form submits after validation. */
export type ClinicSettingsInput = InferType<typeof clinicSettingsInputSchema>;
