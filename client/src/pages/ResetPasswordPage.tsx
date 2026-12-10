import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { resetPasswordApi } from '../api/auth.api';
import { getErrorMessage } from '../api/client';
import { PasswordInput } from '../components/common/PasswordInput';
import { useToast } from '../context/ToastContext';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await resetPasswordApi({ token, password });
      showToast('success', data.message);
      navigate('/login', { replace: true });
    } catch (error) {
      showToast('error', getErrorMessage(error, 'Failed to reset password'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-app-base px-4 py-12 transition-colors">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-app-accent text-app-accent-fg shadow-sm">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-app-primary">
            Choose a new password
          </h1>
          <p className="mt-1 text-sm text-app-muted">
            Enter a new password.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl surface-card p-6 space-y-4"
        >
          {/* <div>
            <label
              htmlFor="token"
              className="block text-sm font-medium text-app-secondary"
            >
              Reset token
            </label>
            <input
              id="token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste your reset token"
              className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary focus:border-app-strong focus:outline-none"
            />
          </div> */}

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-app-secondary"
            >
              New password
            </label>
            <PasswordInput
              id="password"
              value={password}
              onChange={setPassword}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              minLength={8}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-app-accent px-4 py-2.5 text-sm font-semibold text-app-accent-fg hover:opacity-90 disabled:opacity-60 transition-all"
          >
            {submitting ? 'Updating password...' : 'Update password'}
          </button>

          <p className="text-center text-sm text-app-muted">
            <Link
              to="/login"
              className="font-semibold text-app-primary hover:underline"
            >
              Return to Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
