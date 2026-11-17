import { Permission } from '@practio/permissions';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sessionApi, type CurrentUser } from '@/shared/session';
import { store } from '@/shared/store';
import { permissionMiddleware } from './permission-middleware';

function user(role: CurrentUser['role']): CurrentUser {
  return {
    id: 'user-1',
    email: 'ada@example.com',
    firstName: 'Ada',
    lastName: 'Lovelace',
    role,
  };
}

async function signIn(role: CurrentUser['role']) {
  await store.dispatch(
    sessionApi.util.upsertQueryData('currentUser', undefined, user(role)),
  );
}

function locationOf(result: unknown): string | null {
  if (!(result instanceof Response)) return null;

  return result.headers.get('Location');
}

describe('permissionMiddleware', () => {
  beforeEach(() => {
    store.dispatch(sessionApi.util.resetApiState());
  });

  it('continues when the role has the permission', async () => {
    await signIn('admin');
    const next = vi.fn().mockResolvedValue('continued');

    const result = await permissionMiddleware(Permission.SettingsManage)(
      {} as never,
      next,
    );

    expect(next).toHaveBeenCalledOnce();
    expect(result).toBe('continued');
  });

  it('redirects to the dashboard when the role lacks the permission', async () => {
    await signIn('receptionist');
    const next = vi.fn();

    const result = await permissionMiddleware(Permission.SettingsManage)(
      {} as never,
      next,
    );

    expect(next).not.toHaveBeenCalled();
    expect(locationOf(result)).toBe('/');
  });
});
