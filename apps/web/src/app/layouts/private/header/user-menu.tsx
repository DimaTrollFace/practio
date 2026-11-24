import { AccountCircleOutlined, ExpandMore, Logout } from '@mui/icons-material';
import {
  ButtonBase,
  Divider,
  ListItemIcon,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import clsx from 'clsx';
import { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'react-toastify';
import { useLogout } from '@/features/auth';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { formatFullName } from '@/entities/employee';
import { useCurrentUserQuery } from '@/entities/session';
import { TemplateUser } from '@/shared/components/templates';
import styles from './user-menu.module.scss';

export function UserMenu() {
  const { t } = useTranslate();
  const navigate = useNavigate();
  // The auth middleware loads the user before private routes render,
  // so this reads the cached result.
  const { data: user } = useCurrentUserQuery();
  const { logout, isLoading } = useLogout();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const buttonId = useId();
  const menuId = useId();
  const isOpen = Boolean(anchor);

  if (!user) return null;

  const fullName = formatFullName(user);

  const close = () => {
    setAnchor(null);
  };

  const openProfile = () => {
    close();
    navigate(routes.profile.$path());
  };

  const signOut = async () => {
    close();

    const isLoggedOut = await logout();
    if (!isLoggedOut) {
      toast.error(t('logout-failed'));
    }

    navigate(routes.login.$path(), { replace: true });
  };

  const controlledMenuId = isOpen ? menuId : undefined;

  return (
    <>
      <ButtonBase
        aria-controls={controlledMenuId}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={t('user-menu-open')}
        className={styles.trigger}
        data-testid="user-menu-trigger"
        id={buttonId}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        <TemplateUser name={fullName} classes={{ name: styles.triggerName }} />
        <ExpandMore aria-hidden className={styles.chevron} />
      </ButtonBase>
      <Menu
        anchorEl={anchor}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        id={menuId}
        open={isOpen}
        slotProps={{
          list: { 'aria-labelledby': buttonId },
          paper: { className: styles.paper },
        }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        onClose={close}
      >
        <div className={styles.identity}>
          <Typography className={styles.identityName} component="p">
            {fullName}
          </Typography>
          <Typography className={styles.identityEmail} component="p">
            {user.email}
          </Typography>
        </div>
        <MenuItem
          className={styles.item}
          data-testid="user-menu-profile"
          onClick={openProfile}
        >
          <ListItemIcon className={styles.itemIcon}>
            <AccountCircleOutlined />
          </ListItemIcon>
          {t('user-menu-profile')}
        </MenuItem>
        <Divider className={styles.divider} />
        <MenuItem
          className={clsx(styles.item, styles.danger)}
          data-testid="user-menu-logout"
          disabled={isLoading}
          onClick={signOut}
        >
          <ListItemIcon className={styles.itemIcon}>
            <Logout />
          </ListItemIcon>
          {t('user-menu-logout')}
        </MenuItem>
      </Menu>
    </>
  );
}
