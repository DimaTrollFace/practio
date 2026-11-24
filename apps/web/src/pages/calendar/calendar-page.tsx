import { Typography } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import {
  DataGridContainer,
  DataGridSegment,
} from '@/shared/components/data-grid';
import { HeaderSlotContent } from '@/shared/components/header-slot';
import {
  AppointmentsCalendar,
  AppointmentsCalendarDataProvider,
  AppointmentsFilters,
} from '@/features/appointments';

function CalendarView() {
  const { t } = useTranslate();

  return (
    <>
      <HeaderSlotContent>
        <Typography
          variant="h4"
          component="h1"
          noWrap
          data-testid="calendar-title"
        >
          {t('calendar-title')}
        </Typography>
      </HeaderSlotContent>
      <DataGridContainer>
        <DataGridSegment>
          <AppointmentsFilters />
        </DataGridSegment>
        <DataGridSegment isFilling>
          <AppointmentsCalendar />
        </DataGridSegment>
      </DataGridContainer>
    </>
  );
}

// The clinic's week of appointments, filtered from the URL.
export function CalendarPage() {
  return (
    <AppointmentsCalendarDataProvider>
      <CalendarView />
    </AppointmentsCalendarDataProvider>
  );
}
