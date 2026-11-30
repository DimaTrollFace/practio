import { ArrowBackOutlined, HomeOutlined } from '@mui/icons-material';
import { Button, Typography } from '@mui/material';
import { Link, useLocation, useNavigate } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { HeaderSlotContent } from '@/shared/components/header-slot';
import styles from './not-found-page.module.scss';

// Any private URL that matches no route. Guests never get here: the auth
// guard sends them to login first.
export function NotFoundPage() {
  const { t } = useTranslate();
  const navigate = useNavigate();
  const location = useLocation();
  // React Router keys the first location of a session 'default': a pasted
  // link has no page in the app to go back to.
  const isFirstPage = location.key === 'default';
  const isBackShown = !isFirstPage;

  return (
    <>
      <HeaderSlotContent>
        <Typography
          variant="h4"
          component="h1"
          noWrap
          data-testid="not-found-title"
        >
          {t('not-found-title')}
        </Typography>
      </HeaderSlotContent>
      <div className={styles.root} data-testid="not-found">
        <p className={styles.code} aria-hidden="true">
          404
        </p>
        <div className={styles.text}>
          <Typography variant="h5" component="h2">
            {t('not-found-heading')}
          </Typography>
          <Typography
            className={styles.description}
            variant="body1"
            color="text.secondary"
          >
            {t('not-found-description')}
          </Typography>
          <Typography
            className={styles.path}
            variant="body2"
            color="text.secondary"
            data-testid="not-found-path"
          >
            {location.pathname}
          </Typography>
        </div>
        <div className={styles.actions}>
          {isBackShown && (
            <Button
              onClick={() => navigate(-1)}
              variant="outlined"
              startIcon={<ArrowBackOutlined />}
              data-testid="not-found-back"
            >
              {t('not-found-back')}
            </Button>
          )}
          <Button
            component={Link}
            to={routes.$buildPath({})}
            variant="contained"
            startIcon={<HomeOutlined />}
            data-testid="not-found-home"
          >
            {t('not-found-home')}
          </Button>
        </div>
      </div>
    </>
  );
}
