import { fakeBaseQuery } from '@reduxjs/toolkit/query';
import { createApi } from '@reduxjs/toolkit/query/react';

export type ApiError = {
  code: number;
  data: unknown;
};

// Every cache tag of the app. Declared here, not added with
// enhanceEndpoints, so the store's state type includes them and selectors of
// tagged endpoints accept store.getState(). The names are the only contract
// between slices: one slice provides a tag, another invalidates it, and
// neither imports the other.
export enum RTK_TAGS {
  // The signed-in user (/me), by id. Saving that user invalidates it.
  CurrentUser = 'CurrentUser',
  // The clinic has one settings row: saving it refreshes every reader.
  ClinicSettings = 'ClinicSettings',
  // One short list: any change refetches it whole.
  Genders = 'Genders',
  // Creating, changing or deleting a patient refreshes every cached page of the list.
  PatientList = 'PatientList',
  // One patient, by id: saving it refreshes the patient page.
  Patient = 'Patient',
  // Creating, changing or deleting an employee refreshes every cached page of the list.
  EmployeeList = 'EmployeeList',
  // One employee, by id: saving it refreshes the employee page.
  Employee = 'Employee',
  // The slots of one employee, by employee id: any change refetches the week.
  WorkingSlots = 'WorkingSlots',
  // The overrides of one employee, by employee id: any change refetches every
  // loaded range of that employee.
  WorkingSlotOverrides = 'WorkingSlotOverrides',
  // One appointment by id; the id `LIST` is every cached range of the calendar.
  Appointment = 'Appointment',
  // Every employee's working days, as the calendar reads them: any change to
  // an employee, a working slot or an override refetches every cached range.
  EmployeeSchedules = 'EmployeeSchedules',
  // Dashboard totals by period. Nothing invalidates them: they are refetched
  // when the dashboard opens and by its refresh button.
  ReportsOverview = 'ReportsOverview',
}

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fakeBaseQuery<ApiError>(),
  tagTypes: Object.values(RTK_TAGS),
  endpoints: () => ({}),
});
