import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/auth';

interface AuthCardProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  sign_up: boolean;
  footer_text: string;
  footer_link: { to: string; label: string };
}

// the login forms are hosted by auth0
export default function AuthCard({ icon, title, subtitle, sign_up, footer_text, footer_link }: AuthCardProps) {
  const { enabled, loading, signed_in, sign_in } = useAuth();
  const location = useLocation();
  const return_to = (location.state as { returnTo?: string } | null)?.returnTo ?? '/';

  if (enabled && signed_in) {
    return <Navigate to={return_to} replace />;
  }

  const disabled = !enabled || loading;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            {icon}
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {subtitle}
          </p>
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
          <button
            type="button"
            disabled={disabled}
            onClick={() => void sign_in({ sign_up, return_to })}
            className="h-11 w-full rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sign_up ? 'Sign up with email' : 'Sign in with email'}
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => void sign_in({ sign_up, google: true, return_to })}
            className="h-11 w-full rounded-lg border border-input bg-background px-4 text-sm font-semibold text-foreground transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
          >
            Continue with Google
          </button>

          {!enabled && (
            <div role="status" className="rounded-lg border border-border bg-secondary p-3 text-sm text-muted-foreground">
              Sign in is not set up on this copy of the app.{' '}
              <Link to="/" className="font-semibold text-primary hover:underline">
                Continue to the app
              </Link>
            </div>
          )}

          <p className="text-center text-sm text-muted-foreground">
            {footer_text}{' '}
            <Link to={footer_link.to} state={location.state} className="font-semibold text-primary hover:underline">
              {footer_link.label}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
