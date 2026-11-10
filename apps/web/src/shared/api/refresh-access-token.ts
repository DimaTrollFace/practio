import { clearAccessToken, setAccessToken } from './access-token';
import type { components } from './schema';

const REFRESH_LOCK = 'practio-refresh-access-token';

type RefreshResponse = components['schemas']['LoginResponseDto'];

// Same-tab callers share one refresh. Other tabs wait on the Web Lock below.
let refreshInFlight: Promise<boolean> | undefined;

export function refreshAccessToken(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = refreshAcrossTabs().finally(() => {
    refreshInFlight = undefined;
  });

  return refreshInFlight;
}

async function refreshAcrossTabs(): Promise<boolean> {
  if (!navigator.locks) return requestRefresh();

  return navigator.locks.request(REFRESH_LOCK, () => requestRefresh());
}

async function requestRefresh(): Promise<boolean> {
  try {
    const response = await fetch(
      new URL('/api/auth/refresh', window.location.origin),
      { method: 'POST', credentials: 'include' },
    );
    if (!response.ok) {
      clearAccessToken();
      return false;
    }

    const data = (await response.json()) as RefreshResponse;
    if (!data.accessToken) {
      clearAccessToken();
      return false;
    }

    setAccessToken(data.accessToken);
    return true;
  } catch {
    clearAccessToken();
    return false;
  }
}
