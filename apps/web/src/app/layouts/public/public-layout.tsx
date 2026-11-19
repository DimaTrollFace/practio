import { Outlet } from 'react-router';
import styles from './public-layout.module.scss';

export function PublicLayout() {
  return (
    <div className={styles.root}>
      <Outlet />
    </div>
  );
}
