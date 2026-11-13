import { Menu } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { useTranslate } from '../../../../shared/hooks/use-translate';
import styles from './bar.module.scss';

type MobileBarProps = {
  onOpen: () => void;
};

export function MobileBar({ onOpen }: MobileBarProps) {
  const { t } = useTranslate();

  return (
    <header className={styles.bar}>
      <IconButton aria-label={t('nav-open')} onClick={onOpen}>
        <Menu />
      </IconButton>
    </header>
  );
}
