import { Check, Close, FilterAltOff, FilterList } from '@mui/icons-material';
import { Button, Drawer, IconButton, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslate } from '@/shared/i18n';
import { useOpen } from '@/shared/hooks/use-open';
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
  const { isOpen, onOpen, onClose } = useOpen();

  const apply = () => {
    onApply?.();
    onClose();
  };

  return (
    <div className={styles.root}>
      <Button
        startIcon={<FilterList />}
        onClick={onOpen}
        data-testid="filter-panel-open"
      >
        {t('filter-panel-open')}
      </Button>
      <Drawer
        anchor="right"
        open={isOpen}
        onClose={onClose}
        slotProps={{ paper: { className: styles.paper } }}
        data-testid="filter-panel-drawer"
      >
        <div className={styles.header}>
          <Typography variant="h6" component="h2">
            {t('filter-panel-title')}
          </Typography>
          <IconButton
            aria-label={t('filter-panel-close')}
            onClick={onClose}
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
            // Never disabled: leaving a field applies it and starts loading,
            // and a tap on Apply must still close the drawer.
            data-testid="filter-panel-apply"
          >
            {t('filter-panel-apply')}
          </Button>
        </div>
      </Drawer>
    </div>
  );
};
