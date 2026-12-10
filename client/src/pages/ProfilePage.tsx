import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { updateProfileApi } from '../api/auth.api';
import { getErrorMessage } from '../api/client';
import { AppLayout } from '../components/layout/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function ProfilePage() {
  const { user, updateUserState } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updatedUser = await updateProfileApi({
        name: name.trim(),
        avatarUrl: avatarUrl.trim() || null,
      });
      updateUserState(updatedUser);
      showToast('success', 'Profile updated successfully');
    } catch (error) {
      showToast('error', getErrorMessage(error, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Profile Settings">
      {() => (
        <div className="mx-auto max-w-2xl">
          <div className="rounded-xl surface-card p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-app-primary">Your Profile</h2>
            <p className="mt-1 text-sm text-app-muted">
              Manage your display name and profile picture across workspaces.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-sm font-medium text-app-secondary"
                >
                  Email address
                </label>
                <input
                  id="profile-email"
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-muted cursor-not-allowed"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-sm font-medium text-app-secondary"
                >
                  Full name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary focus:border-app-strong focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-avatar"
                  className="block text-sm font-medium text-app-secondary"
                >
                  Avatar URL (optional)
                </label>
                <input
                  id="profile-avatar"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.png"
                  className="mt-1 w-full rounded-lg border border-app-subtle bg-app-elevated px-3 py-2 text-sm text-app-primary placeholder:text-app-muted focus:border-app-strong focus:outline-none"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-app-accent px-4 py-2 text-sm font-semibold text-app-accent-fg hover:opacity-90 disabled:opacity-60 transition-all"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
