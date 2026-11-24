import { SearchOutlined } from '@mui/icons-material';
import { InputAdornment, Typography } from '@mui/material';
import { useState } from 'react';
import { useToday, useTranslate } from '@/shared/i18n';
import {
  DataGridContainer,
  DataGridSegment,
} from '@/shared/components/data-grid';
import { HeaderActions } from '@/shared/components/header-actions';
import { HeaderSlotContent } from '@/shared/components/header-slot';
import { Input } from '@/shared/components/input';
import { WeekPicker } from '@/shared/components/week-picker';
import { useWeek } from '@/shared/hooks/use-week';
import { AppointmentsCalendar } from '@/features/appointments';
import styles from './calendar-page.module.scss';

// The clinic's week of appointments. The week picks what the server sends;
// the search only narrows what is already loaded.
export function CalendarPage() {
  const { t } = useTranslate();
  const [weekAnchor, setWeekAnchor] = useState(useToday());
  const week = useWeek(weekAnchor);
  const [search, setSearch] = useState('');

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
        <HeaderActions>
          <Input
            className={styles.search}
            fullWidth={false}
            size="small"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('calendar-search-placeholder')}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlined fontSize="small" />
                  </InputAdornment>
                ),
              },
              htmlInput: { 'data-testid': 'calendar-search' },
            }}
          />
          <WeekPicker value={weekAnchor} onChange={setWeekAnchor} />
        </HeaderActions>
      </HeaderSlotContent>
      <DataGridContainer>
        <DataGridSegment fill>
          <AppointmentsCalendar week={week} search={search} />
        </DataGridSegment>
      </DataGridContainer>
    </>
  );
}
