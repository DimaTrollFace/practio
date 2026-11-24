export function loadEmployeesPage() {
  return import('./employees-page').then((module) => module.EmployeesPage);
}

export function loadEmployeeCreatePage() {
  return import('./employee-create-page').then(
    (module) => module.EmployeeCreatePage,
  );
}

export function loadEmployeeLayout() {
  return import('./employee-layout').then((module) => module.EmployeeLayout);
}

export function loadEmployeeGeneralTab() {
  return import('./employee-general-tab').then(
    (module) => module.EmployeeGeneralTab,
  );
}

export function loadEmployeeSchedulesTab() {
  return import('./employee-schedules-tab').then(
    (module) => module.EmployeeSchedulesTab,
  );
}
