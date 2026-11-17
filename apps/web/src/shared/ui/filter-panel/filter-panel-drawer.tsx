import { Check, Close, FilterAltOff, FilterList } from '@mui/icons-material';
import { Button, Drawer, IconButton, Typography } from '@mui/material';
import { type ReactNode, useState } from 'react';
import { useTranslate } from '@/shared/i18n';
import styles from './filter-panel-drawer.module.scss';

type FilterPanelDrawerProps = {
  children: ReactNode;
  onClear: () => void;
  onApply?: () => void;
  isLoading: boolean;
  isClearable: boolean;
};

/** Mobile layout: a Filters button that opens the fields in a right drawer. */
export const FilterPanelDrawer = ({
  children,
  onClear,
  onApply,
  isLoading,
  isClearable,
}: FilterPanelDrawerProps) => {
  const { t } = useTranslate();
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);

  const apply = () => {
    onApply?.();
    close();
  };

  return (
    <div className={styles.root}>
      <Button
        startIcon={<FilterList />}
        onClick={() => setOpen(true)}
        data-testid="filter-panel-open"
      >
        {t('filter-panel-open')}
      </Button>
      <Drawer
        anchor="right"
        open={open}
        onClose={close}
        slotProps={{ paper: { className: styles.paper } }}
        data-testid="filter-panel-drawer"
      >
        <div className={styles.header}>
          <Typography variant="h6" component="h2">
            {t('filter-panel-title')}
          </Typography>
          <IconButton
            aria-label={t('filter-panel-close')}
            onClick={close}
            data-testid="filter-panel-close"
          >
            <Close />
          </IconButton>
        </div>
        <div className={styles.fields}>{children}</div>
        <div className={styles.footer}>
          <Button
            variant="outlined"
            fullWidth
            startIcon={<FilterAltOff />}
            onClick={onClear}
            disabled={isLoading || !isClearable}
            data-testid="filter-panel-clear"
          >
            {t('filter-panel-clear')}
          </Button>
          <Button
            variant="contained"
            fullWidth
            startIcon={<Check />}
            onClick={apply}
            disabled={isLoading}
            data-testid="filter-panel-apply"
          >
            {t('filter-panel-apply')}
          </Button>
        </div>
      </Drawer>
    </div>
  );
};
