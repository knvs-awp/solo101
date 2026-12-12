import { useCallback, type ReactNode } from 'react';
import { Auth0Provider, useAuth0, type AppState } from '@auth0/auth0-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';

const domain = import.meta.env.VITE_AUTH0_DOMAIN;
const client_id = import.meta.env.VITE_AUTH0_CLIENT_ID;
const audience = import.meta.env.VITE_AUTH0_AUDIENCE;

// without auth0 settings the app runs as if signed in
export const auth_enabled = Boolean(domain && client_id && audience);

export interface sign_in_options {
  sign_up?: boolean;
  google?: boolean;
  return_to?: string;
}

export interface auth_state {
  enabled: boolean;
  loading: boolean;
  signed_in: boolean;
  user_name: string | undefined;
  sign_in: (options?: sign_in_options) => Promise<void>;
  sign_out: () => Promise<void>;
  get_token: () => Promise<string | undefined>;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const on_redirect = useCallback(
    (state?: AppState) => navigate(state?.returnTo ?? '/', { replace: true }),
    [navigate],
  );

  if (!auth_enabled) {
    return <>{children}</>;
  }
  return (
    <Auth0Provider
      domain={domain!}
      clientId={client_id!}
      authorizationParams={{ redirect_uri: window.location.origin, audience: audience! }}
      cacheLocation="localstorage"
      useRefreshTokens
      useRefreshTokensFallback
      onRedirectCallback={on_redirect}
    >
      {children}
    </Auth0Provider>
  );
}

const no_auth_state: auth_state = {
  enabled: false,
  loading: false,
  signed_in: true,
  user_name: undefined,
  sign_in: async () => {},
  sign_out: async () => {},
  get_token: async () => undefined,
};

function useAuth0State(): auth_state {
  const auth0 = useAuth0();
  const { loginWithRedirect, logout, getAccessTokenSilently } = auth0;

  const sign_in = useCallback(async (options: sign_in_options = {}) => {
    await loginWithRedirect({
      appState: { returnTo: options.return_to ?? '/' },
      authorizationParams: {
        ...(options.sign_up ? { screen_hint: 'signup' } : {}),
        ...(options.google ? { connection: 'google-oauth2' } : {}),
      },
    });
  }, [loginWithRedirect]);

  const sign_out = useCallback(async () => {
    await logout({ logoutParams: { returnTo: window.location.origin } });
  }, [logout]);

  const get_token = useCallback(async () => getAccessTokenSilently(), [getAccessTokenSilently]);

  return {
    enabled: true,
    loading: auth0.isLoading,
    signed_in: auth0.isAuthenticated,
    user_name: auth0.user?.name,
    sign_in,
    sign_out,
    get_token,
  };
}

function useNoAuthState(): auth_state {
  return no_auth_state;
}

// fixed at build time, so the same hook is always used
export const useAuth: () => auth_state = auth_enabled ? useAuth0State : useNoAuthState;

export function RequireAuth({ children }: { children: ReactNode }) {
  const { loading, signed_in } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }
  if (!signed_in) {
    return <Navigate to="/login" replace state={{ returnTo: location.pathname + location.search }} />;
  }
  return <>{children}</>;
}
