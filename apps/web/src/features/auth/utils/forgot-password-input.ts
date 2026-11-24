import { object, string, type InferType } from 'yup';

export const forgotPasswordInputSchema = object({
  email: string().default('').trim().lowercase().email().required(),
});

export type ForgotPasswordInput = InferType<typeof forgotPasswordInputSchema>;

export const forgotPasswordInputDefaults =
  forgotPasswordInputSchema.getDefault();
