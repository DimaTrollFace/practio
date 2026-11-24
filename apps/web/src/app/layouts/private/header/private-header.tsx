import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { UserMenu } from './user-menu';
import styles from './header.module.scss';

export function PrivateHeader() {
  return (
    <header className={styles.header}>
      <HeaderSlotOutlet className={styles.slot} />
      <UserMenu />
    </header>
  );
}
