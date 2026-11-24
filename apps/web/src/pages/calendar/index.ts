export function loadCalendarPage() {
  return import('./calendar-page').then((module) => module.CalendarPage);
}
