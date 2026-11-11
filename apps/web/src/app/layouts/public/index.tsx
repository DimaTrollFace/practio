import { Outlet } from 'react-router';
import styles from './index.module.scss';

export function PublicLayout() {
  return (
    <div className={styles.root}>
      <Outlet />
    </div>
  );
}
