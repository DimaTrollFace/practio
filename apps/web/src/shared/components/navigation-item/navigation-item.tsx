import React, {
  HTMLAttributes,
  MouseEvent,
  useCallback,
  useId,
  useMemo,
  useState,
} from 'react';

import { ExpandMore } from '@mui/icons-material';
import {
  Collapse,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import clsx from 'clsx';
import { resolvePath, To, useLocation, matchPath, Link } from 'react-router';
import style from './navigation-item.module.scss';
import { useOpen } from '@/shared/hooks/use-open';

// A section stays active on its inner pages (/employees/42/general). The root
// would match every page, so it is exact.
const checkIsPathMatching = (to: To, pathname: string): boolean => {
  const path = resolvePath(to).pathname;
  return !!matchPath({ path, end: path === '/' }, pathname);
};

const checkIsActive = (
  option: Pick<NavigationItemOption, 'to' | 'options' | 'isActive'>,
  pathname: string,
): boolean => {
  const { to, options, isActive } = option;

  if (isActive) return true;
  if (to && checkIsPathMatching(to, pathname)) return true;
  if (options) return options.some((op) => checkIsActive(op, pathname));

  return false;
};

// Where a group leads when there is no room to list its pages: its own path,
// otherwise its first page.
const findFirstLink = (
  option: Pick<NavigationItemOption, 'to' | 'options'>,
): To | undefined => {
  if (option.to) return option.to;
  for (const child of option.options ?? []) {
    const link = findFirstLink(child);
    if (link) return link;
  }
  return undefined;
};

// The row is a ListItemButton: an <a> for links, a <div> for group headers.
// Its own props (sx, selected, ...) and the native attributes, typed for any
// HTMLElement so they fit both, are spread onto it. `title` is the label
// here, not the HTML tooltip.
type RowProps = Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'>;

export interface NavigationItemOption extends RowProps {
  title: string;
  Icon?: React.ReactNode;
  to?: To;
  options?: NavigationItemOption[];
  isActive?: boolean;
  /** Rendered as the row's data-testid. */
  testId?: string;
}

interface Props extends NavigationItemOption {
  level: number;
  /** The narrow rail: labels hidden, groups become links to their first page. */
  isCollapsed?: boolean;
  /** Called after a link is clicked, e.g. to close the mobile drawer. */
  onNavigate?: () => void;
}

export const NavigationItem: React.FC<Props> = ({
  Icon,
  title,
  options,
  to,
  level,
  isActive: isActiveProp,
  isCollapsed = false,
  onNavigate,
  testId,
  className: classNameProp,
  onClick,
  ...rest
}) => {
  const { pathname } = useLocation();
  const listId = useId();

  const subItems = useMemo(() => {
    return options ?? [];
  }, [options]);
  const isAnySubItem = subItems.length > 0;

  const isActive = useMemo(() => {
    return checkIsActive({ to, options, isActive: isActiveProp }, pathname);
  }, [to, pathname, options, isActiveProp]);

  const { isOpen, onOpen, onToggle } = useOpen(isActive);

  // Entering the group from elsewhere (a link, a redirect, Back) opens it.
  const [isPreviouslyActive, setIsPreviouslyActive] = useState(isActive);
  if (isActive !== isPreviouslyActive) {
    setIsPreviouslyActive(isActive);
    if (isActive) {
      onOpen();
    }
  }

  // Expanded, a group header opens and closes its pages. Collapsed, there is
  // no room for the list, so it links to its first page instead.
  const isGroupHeader = isAnySubItem && !isCollapsed;
  const linkTo = isGroupHeader
    ? undefined
    : findFirstLink({ to, options: subItems });

  const handleLinkClick = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      onClick?.(event);
      onNavigate?.();
    },
    [onClick, onNavigate],
  );

  const handleHeaderClick = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      onClick?.(event);
      if (isGroupHeader) {
        onToggle();
      }
    },
    [onClick, isGroupHeader, onToggle],
  );

  const className = clsx(
    classNameProp,
    style.item,
    level > 1 && style.itemInner,
    isActive && style.itemActive,
  );

  const isHiddenWhenCollapsed = isCollapsed ? true : undefined;
  const currentPage = isActive ? 'page' : undefined;
  const collapsedAttribute = isCollapsed ? 'true' : undefined;
  const collapsedTitle = isCollapsed ? title : undefined;
  const controlledListId = isGroupHeader ? listId : undefined;
  const isExpanded = isGroupHeader ? isOpen : undefined;

  const content = (
    <>
      <ListItemIcon className={style.icon}>{Icon}</ListItemIcon>
      <ListItemText
        className={style.text}
        primary={title}
        slotProps={{ primary: { 'aria-hidden': isHiddenWhenCollapsed } }}
      />
      {isGroupHeader && (
        <ExpandMore className={clsx(style.arrow, isOpen && style.arrowOpen)} />
      )}
    </>
  );

  return (
    <li className={style.root}>
      {linkTo ? (
        <ListItemButton
          {...rest}
          disableGutters
          disableRipple
          aria-current={currentPage}
          className={className}
          component={Link}
          data-testid={testId}
          data-collapsed={collapsedAttribute}
          title={collapsedTitle}
          to={linkTo}
          onClick={handleLinkClick}
        >
          {content}
        </ListItemButton>
      ) : (
        <ListItemButton
          {...rest}
          disableGutters
          disableRipple
          aria-controls={controlledListId}
          aria-expanded={isExpanded}
          className={className}
          data-testid={testId}
          onClick={handleHeaderClick}
        >
          {content}
        </ListItemButton>
      )}
      {isGroupHeader && (
        <Collapse in={isOpen} id={listId} unmountOnExit>
          <List className={style.children} disablePadding>
            {subItems.map((option, i) => (
              <NavigationItem
                key={i}
                {...option}
                level={level + 1}
                onNavigate={onNavigate}
              />
            ))}
          </List>
        </Collapse>
      )}
    </li>
  );
};
