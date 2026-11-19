import { FilterAltOff } from '@mui/icons-material';
import { Button, useMediaQuery, useTheme } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslate } from '@/shared/i18n';
import { FilterPanelDrawer } from './filter-panel-drawer';
import styles from './filter-panel.module.scss';

export type FilterPanelProps = {
  /** The fields. The caller decides what to render and how. */
  children: ReactNode;
  onClear: () => void;
  /** Called by the Apply button in the mobile drawer; the drawer then closes. */
  onApply?: () => void;
  /** Forces a layout. When omitted, the screen size decides. */
  isMobile?: boolean;
  /**
   * Disables Clear, e.g. while the filtered list is loading. Apply in the
   * drawer stays enabled so it can always close the drawer.
   */
  isLoading?: boolean;
  /**
   * Whether any field holds a value Clear would remove. When false, Clear is
   * disabled. Defaults to true.
   */
  isClearable?: boolean;
};

/**
 * Lays out filter fields: inline with a Clear button on desktop, behind a
 * button that opens a right-side drawer with Clear and Apply on mobile.
 * Holds no filter state.
 */
export const FilterPanel = ({
  children,
  onClear,
  onApply,
  isMobile,
  isLoading = false,
  isClearable = true,
}: FilterPanelProps) => {
  const { t } = useTranslate();
  const theme = useTheme();
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));

  if (isMobile ?? isSmallScreen) {
    return (
      <FilterPanelDrawer
        onClear={onClear}
        onApply={onApply}
        isLoading={isLoading}
        isClearable={isClearable}
      >
        {children}
      </FilterPanelDrawer>
    );
  }

  return (
    <div className={styles.root} data-testid="filter-panel">
      <div className={styles.fields}>{children}</div>
      <Button
        startIcon={<FilterAltOff />}
        onClick={onClear}
        disabled={isLoading || !isClearable}
        data-testid="filter-panel-clear"
      >
        {t('filter-panel-clear')}
      </Button>
    </div>
  );
};
