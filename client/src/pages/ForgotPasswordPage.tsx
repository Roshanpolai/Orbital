import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { forgotPasswordApi } from '../api/auth.api';
import { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';

export function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [devResetToken, setDevResetToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await forgotPasswordApi(email);
      setSubmittedMessage(data.message);
      setDevResetToken(data.devResetToken ?? null);
      showToast('info', 'Reset instructions generated.');
    } catch (error) {
      showToast('error', getErrorMessage(error, 'Failed to request password reset'));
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
            Reset your password
          </h1>
          <p className="mt-1 text-sm text-app-muted">
            Enter your account email and we&apos;ll send you a reset link.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl surface-card p-6 space-y-4"
        >
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-app-secondary">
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

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-app-accent px-4 py-2.5 text-sm font-semibold text-app-accent-fg hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            {submitting ? 'Sending link...' : 'Send reset link'}
          </button>

          {submittedMessage && (
            <div className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-200 space-y-2">
              <p>{submittedMessage}</p>
              {devResetToken && (
                <div className="pt-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-300">
                    Development Preview Link:
                  </p>
                  <Link
                    to={`/reset-password?token=${devResetToken}`}
                    className="mt-1 inline-block font-semibold text-indigo-600 underline dark:text-indigo-400"
                  >
                    Continue to Reset Password →
                  </Link>
                </div>
              )}
            </div>
          )}

          <div className="text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-app-muted hover:text-app-primary transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Sign in
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
