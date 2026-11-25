import { object, type InferType } from 'yup';
import {
  confirmPasswordRule,
  newPasswordRule,
} from '@/shared/utils/password-rules';

export const resetPasswordInputSchema = object({
  password: newPasswordRule(),
  confirmPassword: confirmPasswordRule('password'),
});

export type ResetPasswordInput = InferType<typeof resetPasswordInputSchema>;

export const resetPasswordInputDefaults = resetPasswordInputSchema.getDefault();
