import { Drawer } from '@mui/material';
import { Navigation } from '../navigation';
import styles from './drawer.module.scss';

type NavigationDrawerProps = {
  open: boolean;
  onClose: () => void;
};

export function NavigationDrawer({ open, onClose }: NavigationDrawerProps) {
  return (
    <Drawer
      anchor="left"
      open={open}
      slotProps={{ paper: { className: styles.paper } }}
      onClose={onClose}
    >
      <Navigation isCollapsed={false} onNavigate={onClose} />
    </Drawer>
  );
}
