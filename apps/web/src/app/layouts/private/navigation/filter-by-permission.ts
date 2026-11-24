import { resolvePath } from 'react-router';
import type { Permission } from '@practio/permissions';
import type { NavigationItemOption } from '@/shared/components/navigation-item';
import { permissionForPath } from '@/app/router/route-permissions';

// Keeps the items the role may open. The route guard reads the same map
// (permissionForPath), so a visible item always opens. A group stays only
// while it has an item left.
export const filterByPermission = (
  items: Array<NavigationItemOption>,
  checkIsPermitted: (permission: Permission) => boolean,
): Array<NavigationItemOption> =>
  items.flatMap((item) => {
    const permission = item.to
      ? permissionForPath(resolvePath(item.to).pathname)
      : undefined;
    if (permission && !checkIsPermitted(permission)) return [];

    if (!item.options) return [item];

    const options = filterByPermission(item.options, checkIsPermitted);
    return options.length > 0 ? [{ ...item, options }] : [];
  });
