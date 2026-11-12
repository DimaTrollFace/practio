import { object, string, type InferType } from 'yup';

export const resetPasswordInputSchema = object({
  password: string()
    .default('')
    .required()
    .min(8, 'reset-password-min-length')
    .max(72, 'reset-password-max-length'),
  confirmPassword: string()
    .default('')
    .required()
    .test('match', 'reset-password-mismatch', function (value) {
      if (!value) return true;

      return value === this.parent.password;
    }),
});

export type ResetPasswordInput = InferType<typeof resetPasswordInputSchema>;

export const resetPasswordInputDefaults = resetPasswordInputSchema.getDefault();
