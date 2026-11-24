export function loadEmployeesPage() {
  return import('./views/employees-page').then(
    (module) => module.EmployeesPage,
  );
}

export function loadEmployeeCreatePage() {
  return import('./views/employee-create-page').then(
    (module) => module.EmployeeCreatePage,
  );
}

export function loadEmployeeLayout() {
  return import('./views/employee-layout').then(
    (module) => module.EmployeeLayout,
  );
}

export function loadEmployeeGeneralTab() {
  return import('./views/employee-general-tab').then(
    (module) => module.EmployeeGeneralTab,
  );
}

export function loadEmployeeSchedulesTab() {
  return import('./views/employee-schedules-tab').then(
    (module) => module.EmployeeSchedulesTab,
  );
}

export { useSourceEmployees } from './hooks/use-source-employees';
