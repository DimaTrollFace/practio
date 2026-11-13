import { useMediaQuery, useTheme } from '@mui/material';
import { useState } from 'react';
import { Outlet } from 'react-router';
import { PrivateHeader } from './header';
import { MobileNavigation } from './mobile';
import { NavigationRail } from './rail';
import styles from './index.module.scss';

export function PrivateLayout() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className={styles.root}>
      {isMobile ? (
        <MobileNavigation />
      ) : (
        <NavigationRail
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed((value) => !value)}
        />
      )}
      <div
        className={styles.content}
        data-collapsed={!isMobile && collapsed ? 'true' : undefined}
      >
        {isMobile ? null : <PrivateHeader />}
        <Outlet />
      </div>
    </div>
  );
}
