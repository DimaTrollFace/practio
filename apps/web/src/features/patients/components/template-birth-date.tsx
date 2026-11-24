import { dayjs } from '@practio/dates';
import { Typography } from '@mui/material';
import { TemplateDate } from '@/shared/components/templates';

export interface TemplateBirthDateProps {
  /** `YYYY-MM-DD`, or null when unknown. */
  value: string | null;
}

// A calendar day has no time zone: parsed as a local day, so it never shifts
// to the day before the way `new Date('YYYY-MM-DD')` (UTC midnight) does.
export function TemplateBirthDate({ value }: TemplateBirthDateProps) {
  if (!value) {
    return (
      <Typography component="span" variant="body2" color="text.secondary">
        —
      </Typography>
    );
  }

  return <TemplateDate value={dayjs(value).toDate()} />;
}
