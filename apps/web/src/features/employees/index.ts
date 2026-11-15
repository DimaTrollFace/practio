export function loadEmployeesPage() {
  return import('./views/employees-page').then(
    (module) => module.EmployeesPage,
  );
}
