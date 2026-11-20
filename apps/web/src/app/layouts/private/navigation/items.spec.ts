import { hasPermission, Permission, Role, ROLES } from '@practio/permissions';
import { describe, expect, it } from 'vitest';
import { routes } from '@/shared/router';
import { type NavSection, navSections, visibleNavSections } from './items';

const Icon = (() => null) as unknown as NavSection['items'][number]['Icon'];

const sections: NavSection[] = [
  {
    labelKey: 'main',
    items: [
      { labelKey: 'dashboard', to: routes.$path(), Icon },
      { labelKey: 'employees', to: routes.employees.$path(), Icon },
    ],
  },
  {
    labelKey: 'system',
    items: [{ labelKey: 'settings', to: routes.settings.$path(), Icon }],
  },
];

// A group shows as [label, [page labels]].
const labels = (visible: NavSection[]) =>
  visible.map(({ labelKey, items }) => [
    labelKey,
    items.map((item) =>
      item.children
        ? [item.labelKey, item.children.map((child) => child.labelKey)]
        : item.labelKey,
    ),
  ]);

describe('visibleNavSections', () => {
  it('keeps every item the role may open', () => {
    expect(labels(visibleNavSections(sections, () => true))).toEqual([
      ['main', ['dashboard', 'employees']],
      ['system', ['settings']],
    ]);
  });

  it('keeps an item no permission guards, and drops a section left empty', () => {
    expect(labels(visibleNavSections(sections, () => false))).toEqual([
      ['main', ['dashboard']],
    ]);
  });

  it('asks about the permission that guards each route', () => {
    const can = (permission: Permission) =>
      permission === Permission.SettingsManage;

    expect(labels(visibleNavSections(sections, can))).toEqual([
      ['main', ['dashboard']],
      ['system', ['settings']],
    ]);
  });

  describe('groups', () => {
    const grouped: NavSection[] = [
      {
        labelKey: 'system',
        items: [
          {
            labelKey: 'settings',
            to: routes.settings.$path(),
            Icon,
            children: [
              { labelKey: 'clinic', to: routes.settings.clinic.$path() },
              { labelKey: 'open', to: '/settings-free' },
            ],
          },
        ],
      },
    ];

    it('keeps the pages the role may open', () => {
      expect(labels(visibleNavSections(grouped, () => true))).toEqual([
        ['system', [['settings', ['clinic', 'open']]]],
      ]);
    });

    it('drops a group whose own path the role may not open', () => {
      expect(labels(visibleNavSections(grouped, () => false))).toEqual([]);
    });

    it('drops a group left without pages', () => {
      const guarded: NavSection[] = [
        {
          labelKey: 'main',
          items: [
            {
              labelKey: 'group',
              to: '/free',
              Icon,
              children: [
                { labelKey: 'employees', to: routes.employees.$path() },
              ],
            },
          ],
        },
      ];

      expect(labels(visibleNavSections(guarded, () => false))).toEqual([]);
    });
  });

  // What each role sees in the real menu.
  it.each(ROLES.map((role) => [role]))('shows %s the right menu', (role) => {
    const visible = visibleNavSections(navSections, (permission) =>
      hasPermission(role, permission),
    );

    expect(labels(visible)).toEqual([
      [
        'nav-main',
        ['nav-dashboard', 'nav-patients', 'nav-calendar', 'nav-employees'],
      ],
      ...(role === Role.Admin
        ? [
            [
              'nav-system',
              [['nav-settings', ['nav-clinic-settings']], 'nav-permissions'],
            ],
          ]
        : []),
    ]);
  });
});
