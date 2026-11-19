import { Outlet } from 'react-router';
import styles from './root-layout.module.scss';

export function RootLayout() {
  return (
    <div className={styles.root}>
      <Outlet />
    </div>
  );
}
