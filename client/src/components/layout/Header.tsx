import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  Settings,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  fetchNotificationsApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
} from '../../api/notifications.api';
import { useAuth } from '../../context/AuthContext';
import { User } from '../../types';
import { ThemeToggle } from '../common/ThemeToggle';

interface HeaderProps {
  title: string;
  user: User;
  onOpenMobileMenu: () => void;
}

export function Header({ title, user, onOpenMobileMenu }: HeaderProps) {
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [bellOpen, setBellOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const { data: notificationsData } = useQuery({
    queryKey: ['notifications'],
    queryFn: fetchNotificationsApi,
  });

  const markOneMutation = useMutation({
    mutationFn: (id: string) => markNotificationReadApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => markAllNotificationsReadApi(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const notifications = notificationsData?.notifications ?? [];
  const unreadCount = notificationsData?.unreadCount ?? 0;

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-app-subtle bg-app-surface px-3 sm:px-6">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-md p-2 text-app-secondary hover:bg-app-elevated md:hidden shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="truncate text-base sm:text-lg font-semibold text-app-primary">{title}</h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <ThemeToggle />

        {/* Live Notification Bell */}
        <div className="relative" ref={bellRef}>
          <button
            type="button"
            onClick={() => {
              setBellOpen((prev) => !prev);
              setUserMenuOpen(false);
            }}
            className="relative rounded-lg bg-app-elevated p-2 text-app-secondary hover:text-app-primary transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-ai)] px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 rounded-xl surface-card shadow-2xl z-50 overflow-hidden">
              <div className="flex items-center justify-between border-b border-app-subtle px-4 py-3">
                <span className="text-sm font-semibold text-app-primary">
                  Notifications ({unreadCount} unread)
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllMutation.mutate()}
                    disabled={markAllMutation.isPending}
                    className="inline-flex items-center gap-1 text-xs font-medium text-app-secondary hover:text-app-primary"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-app-subtle">
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-app-muted">
                    You&apos;re all caught up! No notifications yet.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        if (!n.isRead) markOneMutation.mutate(n.id);
                      }}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-app-elevated/60 ${
                        n.isRead ? 'bg-app-surface' : 'bg-app-elevated/40'
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          n.isRead ? 'bg-transparent' : 'bg-[var(--accent-ai)]'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-app-primary">{n.title}</p>
                        <p className="mt-0.5 text-xs text-app-secondary leading-snug">
                          {n.message}
                        </p>
                        <p className="mt-1 text-[10px] text-app-muted">
                          {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => {
              setUserMenuOpen((prev) => !prev);
              setBellOpen(false);
            }}
            className="flex items-center gap-2 rounded-lg bg-app-elevated py-1 pl-1.5 pr-2.5 hover:opacity-90 transition-opacity"
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-6 w-6 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-app-accent text-[11px] font-semibold text-app-accent-fg">
                {initials}
              </div>
            )}
            <span className="hidden text-xs font-medium text-app-primary sm:inline">
              {user.name}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-app-muted" />
          </button>

          {userMenuOpen && (
            <div className="fixed right-3 top-16 sm:absolute sm:right-0 sm:top-auto sm:mt-2 w-56 rounded-xl surface-card shadow-2xl z-50 overflow-hidden">
              <div className="border-b border-app-subtle px-4 py-3">
                <p className="truncate text-sm font-semibold text-app-primary">{user.name}</p>
                <p className="truncate text-xs text-app-muted">{user.email}</p>
              </div>
              <div className="p-1.5 space-y-0.5">
                <Link
                  to="/profile"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-app-secondary hover:bg-app-elevated hover:text-app-primary"
                >
                  <Settings className="h-4 w-4 text-app-muted" />
                  Profile Settings
                </Link>
                <Link
                  to="/"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-app-secondary hover:bg-app-elevated hover:text-app-primary"
                >
                  <Globe className="h-4 w-4 text-app-muted" />
                  Product Home
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-rose-500 hover:bg-rose-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
