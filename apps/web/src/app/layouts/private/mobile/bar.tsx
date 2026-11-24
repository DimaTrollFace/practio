import { Menu } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { UserMenu } from '../header/user-menu';
import styles from './bar.module.scss';

type MobileBarProps = {
  onOpen: () => void;
};

export function MobileBar({ onOpen }: MobileBarProps) {
  const { t } = useTranslate();

  return (
    <header className={styles.bar}>
      <div className={styles.row}>
        <IconButton
          aria-label={t('nav-open')}
          data-testid="nav-open"
          onClick={onOpen}
        >
          <Menu />
        </IconButton>
        <HeaderSlotOutlet className={styles.slot} />
        <UserMenu />
      </div>
      {/* Page actions, scrolling sideways; hidden while no page fills it. */}
      <HeaderSlotOutlet
        name="actions"
        className={styles.actions}
        data-testid="mobile-header-actions"
      />
    </header>
  );
}
