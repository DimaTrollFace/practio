export function loadDashboardPage() {
  return import('./dashboard-page').then((module) => module.DashboardPage);
}
