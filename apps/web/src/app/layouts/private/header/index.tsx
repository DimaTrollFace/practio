import { UserMenu } from './user-menu';
import styles from './header.module.scss';

export function PrivateHeader() {
  return (
    <header className={styles.header}>
      <UserMenu />
    </header>
  );
}
