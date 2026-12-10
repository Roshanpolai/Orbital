import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { GoogleAuthButton } from '../components/common/GoogleAuthButton';
import { PasswordInput } from '../components/common/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured:
    'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in server/.env.',
  google_email_unverified: 'Your Google account email must be verified to sign in.',
  google_auth_failed: 'Google sign-in failed. Please try again.',
};

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  useEffect(() => {
    const errorCode = searchParams.get('error');
    if (errorCode) {
      showToast(
        'error',
        GOOGLE_ERROR_MESSAGES[errorCode] || 'Google sign-in failed. Please try again.'
      );
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, showToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      showToast('success', 'Welcome back to Kanbrix!');
      navigate(redirectTo, { replace: true });
    } catch (error) {
      showToast('error', getErrorMessage(error, 'Failed to sign in'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-app-base px-4 py-12 transition-colors">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link
            to="/"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-app-accent text-app-accent-fg shadow-sm hover:opacity-90 transition-opacity"
            title="Back to Kanbrix home"
          >
            <Sparkles className="h-6 w-6" />
          </Link>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-app-primary">
            Sign in to Kanbrix
          </h1>
          <p className="mt-1 text-sm text-app-muted">
            Collaborate with your team and manage projects smarter.
          </p>
        </div>

        <div className="rounded-2xl surface-card p-6 space-y-4">
          <GoogleAuthButton label="Sign in with Google" />

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-app-subtle" />
            <span className="mx-3 text-xs uppercase tracking-wider text-app-muted">or</span>
            <div className="flex-grow border-t border-app-subtle" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-app-secondary"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary placeholder-app-muted focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-app-secondary"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-app-secondary hover:text-app-primary underline-offset-2 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <PasswordInput
                id="password"
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-app-accent px-4 py-2.5 text-sm font-semibold text-app-accent-fg hover:opacity-90 disabled:opacity-60 transition-opacity"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-sm text-app-muted">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-app-primary hover:underline"
            >
              Create one
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
}
