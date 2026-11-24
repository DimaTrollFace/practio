import { useMediaQuery, useTheme } from '@mui/material';
import { useState } from 'react';
import { Outlet } from 'react-router';
import { NativeScroll } from '@/shared/components/native-scroll';
import { PrivateHeader } from './header';
import { MobileNavigation } from './mobile';
import { NavigationRail } from './rail';
import styles from './private-layout.module.scss';

export function PrivateLayout() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className={styles.root}>
      {isMobile ? (
        <MobileNavigation />
      ) : (
        <NavigationRail
          isCollapsed={isCollapsed}
          onToggleCollapsed={() =>
            setIsCollapsed((isPreviouslyCollapsed) => !isPreviouslyCollapsed)
          }
        />
      )}
      <div className={styles.content}>
        {isMobile ? null : <PrivateHeader />}
        {/* Long pages scroll here; pages with height: 100% scroll inside. */}
        <NativeScroll>
          <Outlet />
        </NativeScroll>
      </div>
    </div>
  );
}
