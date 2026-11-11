import { Chip, Typography } from '@mui/material';
import { Outlet } from 'react-router';
import { useTranslate } from '../../../shared/hooks/use-translate';
import globe from './globe.svg';
import styles from './index.module.scss';

export function LoginLayout() {
  const { t } = useTranslate();

  return (
    <div className={styles.root}>
      <section className={styles.brand}>
        <div className={styles.wordmark}>
          <Typography component="p" variant="h4" color="inherit">
            {t('auth-layout-name')}
          </Typography>
          <Chip
            label={t('auth-layout-badge')}
            size="small"
            sx={{
              height: 'auto',
              color: 'inherit',
              bgcolor: 'rgb(255 255 255 / 15%)',
              fontSize: '1.1rem',
              fontWeight: 600,
              letterSpacing: '0.08em',
              lineHeight: '1.4rem',
              textTransform: 'uppercase',
              '& .MuiChip-label': {
                px: '0.6rem',
                py: '0.2rem',
              },
            }}
          />
        </div>
        <p className={styles.tagline}>{t('auth-layout-tagline')}</p>
        <img alt="" className={styles.globe} src={globe} />
      </section>
      <section className={styles.panel}>
        <Outlet />
      </section>
    </div>
  );
}
