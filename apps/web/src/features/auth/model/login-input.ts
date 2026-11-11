import { object, string, type InferType } from 'yup';

export const loginInputSchema = object({
  email: string().default('').trim().lowercase().email().required(),
  password: string().default('').required(),
});

export type LoginInput = InferType<typeof loginInputSchema>;

export const loginInputDefaults = loginInputSchema.getDefault();
