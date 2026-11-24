import type { components } from '@/shared/api';

/** One appointment as the API sends it, with its patient's names. */
export type Appointment = components['schemas']['AppointmentResponseDto'];
