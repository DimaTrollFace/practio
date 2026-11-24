import { type Role, ROLES } from '@practio/permissions';
import { useMemo } from 'react';
import { useTranslate } from '@/shared/i18n';
import type { SelectOption } from '@/shared/components/select';

/** Every role as a select option with its translated name. */
export function useSourceRoles(): { data: SelectOption<Role>[] } {
  const { t } = useTranslate();

  const data = useMemo(
    () => ROLES.map((role) => ({ id: role, title: t(`role-${role}`) })),
    [t],
  );

  return { data };
}
