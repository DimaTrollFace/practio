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

function args(pathname: string) {
  return { request: new Request(`http://localhost${pathname}`) } as never;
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

    const result = await permissionMiddleware(args('/settings'), next);

    expect(next).toHaveBeenCalledOnce();
    expect(result).toBe('continued');
  });

  it('continues on a page without a required permission', async () => {
    await signIn('receptionist');
    const next = vi.fn().mockResolvedValue('continued');

    const result = await permissionMiddleware(args('/profile'), next);

    expect(next).toHaveBeenCalledOnce();
    expect(result).toBe('continued');
  });

  it('checks nested pages against their section', async () => {
    await signIn('receptionist');
    const next = vi.fn();

    const result = await permissionMiddleware(args('/settings/billing'), next);

    expect(next).not.toHaveBeenCalled();
    expect(locationOf(result)).toBe('/');
  });

  it('redirects to the dashboard when the role lacks the permission', async () => {
    await signIn('receptionist');
    const next = vi.fn();

    const result = await permissionMiddleware(args('/settings'), next);

    expect(next).not.toHaveBeenCalled();
    expect(locationOf(result)).toBe('/');
  });
});
