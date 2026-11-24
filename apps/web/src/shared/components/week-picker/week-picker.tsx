import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import TodayRoundedIcon from '@mui/icons-material/TodayRounded';
import { IconButton, InputAdornment, Popover, Tooltip } from '@mui/material';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import type { Dayjs } from '@practio/dates';
import clsx from 'clsx';
import { type ComponentProps, useMemo, useState } from 'react';
import { useDayjs, useTimeZone, useToday, useTranslate } from '@/shared/i18n';
import { Input } from '@/shared/components/input';
import { WeekPickerContext } from './week-picker-context';
import { WeekPickerDay } from './week-picker-day';
import styles from './week-picker.module.scss';

/** Any `div` props; they go to the root. */
export type WeekPickerProps = Omit<ComponentProps<'div'>, 'onChange'> & {
  /** Any moment in the shown week. */
  value: Date;
  /** Gets the moment the chosen week starts on the clinic's clocks. */
  onChange: (weekStart: Date) => void;
};

// Keys that open the calendar from the field, as on a native select.
const OPEN_KEYS = ['Enter', ' ', 'ArrowDown'];

// "16 – 22 Nov 2026", "30 Nov – 6 Dec 2026", "29 Dec 2025 – 4 Jan 2026".
function formatWeek(start: Dayjs, end: Dayjs): string {
  if (start.year() !== end.year()) {
    return `${start.format('D MMM YYYY')} – ${end.format('D MMM YYYY')}`;
  }
  if (start.month() !== end.month()) {
    return `${start.format('D MMM')} – ${end.format('D MMM YYYY')}`;
  }

  return `${start.format('D')} – ${end.format('D MMM YYYY')}`;
}

/**
 * Picks a week on the clinic's clocks: previous and next buttons around a
 * read-only field with the week, which opens a calendar where any day picks
 * its week, and a button in the field back to this week. Weeks start on
 * the locale's first day.
 */
export function WeekPicker({
  value,
  onChange,
  className,
  ...rest
}: WeekPickerProps) {
  const { t } = useTranslate();
  const toDayjs = useDayjs();
  const timeZone = useTimeZone();
  const today = useToday();
  // The field while the calendar is open, or null.
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [hoveredDay, setHoveredDay] = useState<Dayjs | null>(null);

  const weekStart = useMemo(
    () => toDayjs(value).startOf('week'),
    [toDayjs, value],
  );
  const weekEnd = weekStart.add(6, 'day');
  const thisWeekStart = toDayjs(today).startOf('week');
  const isThisWeek = weekStart.isSame(thisWeekStart, 'day');

  const context = useMemo(
    () => ({ weekStart, hoveredDay, onHoverDay: setHoveredDay }),
    [weekStart, hoveredDay],
  );

  const pick = (day: Dayjs) => {
    onChange(day.startOf('week').toDate());
    setAnchor(null);
  };

  return (
    <div
      {...rest}
      className={clsx(styles.root, className)}
      data-testid="week-picker"
    >
      <IconButton
        aria-label={t('week-picker-previous')}
        onClick={() => onChange(weekStart.subtract(7, 'day').toDate())}
        data-testid="week-picker-previous"
      >
        <ChevronLeftRoundedIcon />
      </IconButton>
      <Input
        value={formatWeek(weekStart, weekEnd)}
        readOnly
        disableClearable
        fullWidth={false}
        size="small"
        className={styles.field}
        onClick={(event) => setAnchor(event.currentTarget)}
        onKeyDown={(event) => {
          if (OPEN_KEYS.includes(event.key)) {
            event.preventDefault();
            setAnchor(event.currentTarget);
          }
        }}
        slotProps={{
          htmlInput: {
            'aria-label': t('week-picker-choose'),
            'aria-haspopup': 'dialog',
            'aria-expanded': anchor !== null,
          },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <Tooltip title={t('week-picker-this-week')}>
                  {/* A disabled button fires no events; the span keeps the tooltip. */}
                  <span>
                    <IconButton
                      size="small"
                      edge="end"
                      aria-label={t('week-picker-this-week')}
                      disabled={isThisWeek}
                      onClick={(event) => {
                        // The field behind opens the calendar on click.
                        event.stopPropagation();
                        onChange(thisWeekStart.toDate());
                      }}
                      onKeyDown={(event) => event.stopPropagation()}
                      data-testid="week-picker-this-week"
                    >
                      <TodayRoundedIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              </InputAdornment>
            ),
          },
        }}
        data-testid="week-picker-field"
      />
      <IconButton
        aria-label={t('week-picker-next')}
        onClick={() => onChange(weekStart.add(7, 'day').toDate())}
        data-testid="week-picker-next"
      >
        <ChevronRightRoundedIcon />
      </IconButton>
      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        slotProps={{ paper: { 'aria-label': t('week-picker-choose') } }}
      >
        <WeekPickerContext.Provider value={context}>
          <DateCalendar
            value={weekStart}
            onChange={(day: Dayjs | null) => {
              if (day) {
                pick(day);
              }
            }}
            timezone={timeZone ?? 'system'}
            showDaysOutsideCurrentMonth
            slots={{ day: WeekPickerDay }}
            data-testid="week-picker-calendar"
          />
        </WeekPickerContext.Provider>
      </Popover>
    </div>
  );
}
