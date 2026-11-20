import { TIME_PATTERN } from '@practio/dates';
import { type InferType, object, string } from 'yup';

// The same rules as the API's CreateWorkingSlotRequestDto. The day comes from
// the board column, so it is not a field.
export const workingSlotInputSchema = object({
  startTime: string()
    .default('')
    .required()
    .matches(TIME_PATTERN, 'rule-invalid'),
  endTime: string()
    .default('')
    .required()
    .matches(TIME_PATTERN, 'rule-invalid')
    // Zero-padded `HH:mm` strings sort like the times they hold.
    .test(
      'after-start',
      'employee-schedule-slot-end-after-start',
      (endTime, context) => {
        const startTime: string = context.parent.startTime ?? '';
        const end = endTime ?? '';

        if (!TIME_PATTERN.test(startTime) || !TIME_PATTERN.test(end)) {
          return true;
        }

        return end > startTime;
      },
    ),
});

/** What the slot form submits after validation. */
export type WorkingSlotInput = InferType<typeof workingSlotInputSchema>;

export const workingSlotFormDefaults = workingSlotInputSchema.getDefault();
