import { type InferType, object, string } from 'yup';

// The same limits as the API's CreateGenderRequestDto.
export const genderInputSchema = object({
  title: string().default('').trim().max(50).required(),
});

/** What the form submits after validation. */
export type GenderInput = InferType<typeof genderInputSchema>;

/** The form values before anything is typed. */
export const genderFormDefaults = genderInputSchema.getDefault();
