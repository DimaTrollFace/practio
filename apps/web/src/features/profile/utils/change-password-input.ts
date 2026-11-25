import { type InferType, object, string } from 'yup';
import {
  confirmPasswordRule,
  newPasswordRule,
} from '@/shared/utils/password-rules';

export const changePasswordInputSchema = object({
  // Only checked against the stored one, so no length rules here.
  currentPassword: string().default('').required(),
  newPassword: newPasswordRule(),
  confirmPassword: confirmPasswordRule('newPassword'),
});

/** What the form submits after validation. */
export type ChangePasswordFormInput = InferType<
  typeof changePasswordInputSchema
>;

export const changePasswordInputDefaults =
  changePasswordInputSchema.getDefault();
