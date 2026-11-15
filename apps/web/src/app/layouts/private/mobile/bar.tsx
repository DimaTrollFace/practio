import { Menu } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { useTranslate } from '@/shared/hooks/use-translate';
import { HeaderSlotOutlet } from '@/shared/ui/header-slot';
import { UserMenu } from '../header/user-menu';
import styles from './bar.module.scss';

type MobileBarProps = {
  onOpen: () => void;
};

export function MobileBar({ onOpen }: MobileBarProps) {
  const { t } = useTranslate();

  return (
    <header className={styles.bar}>
      <IconButton
        aria-label={t('nav-open')}
        data-testid="nav-open"
        onClick={onOpen}
      >
        <Menu />
      </IconButton>
      <HeaderSlotOutlet className={styles.slot} />
      <UserMenu />
    </header>
  );
}
