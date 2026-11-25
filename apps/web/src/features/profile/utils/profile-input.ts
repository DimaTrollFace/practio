import { Role, ROLES } from '@practio/permissions';
import { type InferType, mixed, object, string } from 'yup';

// The same limits as the API's UpdateUserRequestDto. The role is sent every
// time; the API checks permissions:write only when it differs.
export const profileInputSchema = object({
  firstName: string().default('').trim().max(100).required(),
  lastName: string().default('').trim().max(100).required(),
  email: string().default('').trim().lowercase().email().max(255).required(),
  role: mixed<Role>().oneOf(ROLES).required(),
});

/** What the form submits after validation. */
export type ProfileInput = InferType<typeof profileInputSchema>;
