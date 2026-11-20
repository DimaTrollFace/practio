import { ExpandMore } from '@mui/icons-material';
import {
  Collapse,
  List,
  ListItemButton,
  ListItemIcon,
  Typography,
} from '@mui/material';
import { useId, useState } from 'react';
import { Link as RouterLink, useMatch } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { NavigationItem } from './item';
import type { NavItem, NavLink } from './items';
import styles from './item-group.module.scss';

type NavigationItemGroupProps = {
  item: NavItem & { children: NavLink[] };
  collapsed: boolean;
  onNavigate?: () => void;
};

// An item with pages under it. Expanded, its header opens and closes the
// list of pages. In the collapsed rail there is no room for the list, so it is
// a plain link to the group's path, which opens its first page.
export function NavigationItemGroup({
  item,
  collapsed,
  onNavigate,
}: NavigationItemGroupProps) {
  const { t } = useTranslate();
  const listId = useId();
  const isActive = Boolean(useMatch({ path: item.to, end: false }));
  const [open, setOpen] = useState(isActive);
  const [wasActive, setWasActive] = useState(isActive);
  const { Icon } = item;

  // Entering the group from elsewhere (a link, the browser's Back) opens it.
  if (isActive !== wasActive) {
    setWasActive(isActive);
    if (isActive) setOpen(true);
  }

  if (collapsed) {
    return <NavigationItem item={item} collapsed onNavigate={onNavigate} />;
  }

  return (
    <li className={styles.root}>
      <ListItemButton
        aria-controls={listId}
        aria-expanded={open}
        className={styles.header}
        data-active={isActive ? 'true' : undefined}
        // The label key, not the label: copy changes must not break e2e.
        data-testid={item.labelKey}
        onClick={() => setOpen((value) => !value)}
      >
        <ListItemIcon className={styles.icon}>
          <Icon className={styles.glyph} />
        </ListItemIcon>
        <Typography
          className={styles.label}
          component="span"
          variant="subtitle2"
        >
          {t(item.labelKey)}
        </Typography>
        <ExpandMore
          className={styles.chevron}
          data-open={open ? 'true' : undefined}
        />
      </ListItemButton>
      <Collapse in={open} id={listId} unmountOnExit>
        <List className={styles.list} disablePadding>
          {item.children.map((child) => (
            <NavigationSubItem
              key={child.labelKey}
              link={child}
              onNavigate={onNavigate}
            />
          ))}
        </List>
      </Collapse>
    </li>
  );
}

type NavigationSubItemProps = {
  link: NavLink;
  onNavigate?: () => void;
};

function NavigationSubItem({ link, onNavigate }: NavigationSubItemProps) {
  const { t } = useTranslate();
  // Stays active on the page's tabs (/settings/clinic/general).
  const match = useMatch({ path: link.to, end: false });

  return (
    <ListItemButton
      aria-current={match ? 'page' : undefined}
      className={styles.subItem}
      component={RouterLink}
      data-testid={link.labelKey}
      selected={Boolean(match)}
      to={link.to}
      onClick={onNavigate}
    >
      <Typography className={styles.label} component="span" variant="subtitle2">
        {t(link.labelKey)}
      </Typography>
    </ListItemButton>
  );
}
