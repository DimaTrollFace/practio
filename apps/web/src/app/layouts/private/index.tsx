import { Outlet } from 'react-router';
import styles from './index.module.scss';

export function PrivateLayout() {
  return (
    <div className={styles.root}>
      <Outlet />
    </div>
  );
}
