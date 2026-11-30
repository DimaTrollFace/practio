import {
  CloudSyncOutlined,
  ErrorOutlineOutlined,
  HomeOutlined,
  RefreshOutlined,
} from '@mui/icons-material';
import { Button, Typography } from '@mui/material';
import { Link, useRouteError } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { HeaderSlotContent } from '@/shared/components/header-slot';
import styles from './route-error.module.scss';

// Messages browsers give when a lazy route's chunk is gone, usually because
// a deploy replaced it while the tab was open.
const CHUNK_LOAD_MESSAGES = [
  'Failed to fetch dynamically imported module',
  'Importing a module script failed',
  'error loading dynamically imported module',
];

function checkIsChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;

  return CHUNK_LOAD_MESSAGES.some((message) => error.message.includes(message));
}

function errorDetails(error: unknown): string {
  if (error instanceof Error) return error.stack ?? error.message;

  return String(error);
}

function reloadPage() {
  window.location.reload();
}

// The ErrorBoundary of a route: what renders when a page, layout or
// middleware throws. Imported eagerly, so it shows even when lazy
// chunks fail to load.
export function RouteError() {
  const { t } = useTranslate();
  const error = useRouteError();
  const isChunkLoadError = checkIsChunkLoadError(error);
  const isDetailsShown = import.meta.env.DEV;
  const details = errorDetails(error);

  const icon = isChunkLoadError ? (
    <CloudSyncOutlined />
  ) : (
    <ErrorOutlineOutlined />
  );
  const heading = isChunkLoadError
    ? t('route-error-update-heading')
    : t('route-error-heading');
  const description = isChunkLoadError
    ? t('route-error-update-description')
    : t('route-error-description');
  const headingTestId = isChunkLoadError
    ? 'route-error-update-heading'
    : 'route-error-heading';

  return (
    <>
      <HeaderSlotContent>
        <Typography
          variant="h4"
          component="h1"
          noWrap
          data-testid="route-error-title"
        >
          {t('route-error-title')}
        </Typography>
      </HeaderSlotContent>
      <div className={styles.root} role="alert" data-testid="route-error">
        <div className={styles.icon}>{icon}</div>
        <div className={styles.text}>
          <Typography variant="h5" component="h2" data-testid={headingTestId}>
            {heading}
          </Typography>
          <Typography
            className={styles.description}
            variant="body1"
            color="text.secondary"
          >
            {description}
          </Typography>
        </div>
        <div className={styles.actions}>
          <Button
            onClick={reloadPage}
            variant="contained"
            startIcon={<RefreshOutlined />}
            data-testid="route-error-reload"
          >
            {t('route-error-reload')}
          </Button>
          <Button
            component={Link}
            to={routes.$buildPath({})}
            reloadDocument
            variant="outlined"
            startIcon={<HomeOutlined />}
            data-testid="route-error-home"
          >
            {t('not-found-home')}
          </Button>
        </div>
        {isDetailsShown && (
          <pre className={styles.details} data-testid="route-error-details">
            {details}
          </pre>
        )}
      </div>
    </>
  );
}
