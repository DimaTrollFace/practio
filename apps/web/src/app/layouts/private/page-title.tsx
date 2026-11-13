import { Typography } from '@mui/material';
import { useTranslate } from '../../../shared/hooks/use-translate';

export function PrivatePageTitle({ labelKey }: { labelKey: string }) {
  const { t } = useTranslate();

  return (
    <Typography component="h1" sx={{ m: 0, p: '2.4rem' }} variant="h3">
      {t(labelKey)}
    </Typography>
  );
}
