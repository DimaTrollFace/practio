import { type Role, ROLES } from '@practio/permissions';
import { type InferType, mixed, object, string } from 'yup';

// The same limits as the API's CreateUserRequestDto.
export const employeeInputSchema = object({
  firstName: string().default('').trim().max(100).required(),
  lastName: string().default('').trim().max(100).required(),
  email: string().default('').trim().lowercase().email().max(255).required(),
  role: mixed<Role>().oneOf(ROLES).nullable().default(null).required(),
});

/** What the form submits after validation. */
export type EmployeeInput = InferType<typeof employeeInputSchema>;

/** What the form holds while editing: no role is picked yet. */
export type EmployeeFormValues = Omit<EmployeeInput, 'role'> & {
  role: Role | null;
};

export const employeeFormDefaults: EmployeeFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  role: null,
};
