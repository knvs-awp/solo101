import { useCallback } from 'react';
import { useAuth } from './auth';

export class api_error extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

const dev_user_id = import.meta.env.VITE_DEV_USER_ID;

// calls /api with the signed in user's token
export function useApi() {
  const { get_token } = useAuth();

  return useCallback(async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    const headers = new Headers(init.headers);
    const token = await get_token();
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    } else if (dev_user_id) {
      headers.set('x-user-id', dev_user_id);
    }
    if (init.body !== undefined && !headers.has('content-type')) {
      headers.set('content-type', 'application/json');
    }

    const response = await fetch(`/api${path}`, { ...init, headers });
    const data: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined);
    if (!response.ok) {
      const message = (data as { error?: unknown } | undefined)?.error;
      throw new api_error(response.status, typeof message === 'string' ? message : 'request failed');
    }
    return data as T;
  }, [get_token]);
}
