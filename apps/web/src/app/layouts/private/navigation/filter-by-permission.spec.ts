import { Permission } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import { routes } from '@/shared/config/routes';
import type { NavigationItemOption } from '@/shared/components/navigation-item';
import { filterByPermission } from './filter-by-permission';

// An item shows as its title; a group as [title, [page titles]].
const titles = (items: NavigationItemOption[]): unknown[] =>
  items.map((item) =>
    item.options ? [item.title, titles(item.options)] : item.title,
  );

const items: NavigationItemOption[] = [
  { title: 'dashboard', to: routes.$path() },
  { title: 'employees', to: routes.employees.$path() },
  { title: 'settings', to: routes.settings.$path() },
];

describe('filterByPermission', () => {
  it('keeps every item the role may open', () => {
    expect(titles(filterByPermission(items, () => true))).toEqual([
      'dashboard',
      'employees',
      'settings',
    ]);
  });

  it('keeps an item no permission guards', () => {
    expect(titles(filterByPermission(items, () => false))).toEqual([
      'dashboard',
    ]);
  });

  it('asks about the permission that guards each route', () => {
    const checkIsPermitted = (permission: Permission) =>
      permission === Permission.SettingsManage;

    expect(titles(filterByPermission(items, checkIsPermitted))).toEqual([
      'dashboard',
      'settings',
    ]);
  });

  describe('groups', () => {
    const grouped: NavigationItemOption[] = [
      {
        title: 'settings',
        options: [
          { title: 'clinic', to: routes.settings.clinic.$path() },
          { title: 'open', to: '/settings-free' },
        ],
      },
    ];

    it('keeps the pages the role may open', () => {
      expect(titles(filterByPermission(grouped, () => true))).toEqual([
        ['settings', ['clinic', 'open']],
      ]);
      expect(titles(filterByPermission(grouped, () => false))).toEqual([
        ['settings', ['open']],
      ]);
    });

    it('drops a group whose own path the role may not open', () => {
      const guarded: NavigationItemOption[] = [
        { ...grouped[0], to: routes.settings.$path() },
      ];

      expect(filterByPermission(guarded, () => false)).toEqual([]);
    });

    it('drops a group left without pages', () => {
      const guarded: NavigationItemOption[] = [
        {
          title: 'group',
          options: [{ title: 'employees', to: routes.employees.$path() }],
        },
      ];

      expect(filterByPermission(guarded, () => false)).toEqual([]);
    });
  });
});
