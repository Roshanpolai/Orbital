import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function GoogleCallbackPage() {
  const { completeOAuthLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    async function finishGoogleLogin() {
      try {
        await completeOAuthLogin();
        if (!active) return;
        showToast('success', 'Signed in with Google!');
        navigate('/dashboard', { replace: true });
      } catch {
        if (!active) return;
        showToast('error', 'Could not complete Google sign-in');
        navigate('/login', { replace: true });
      }
    }

    finishGoogleLogin();
    return () => {
      active = false;
    };
  }, [completeOAuthLogin, navigate, showToast]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white animate-pulse">
          <Sparkles className="h-6 w-6" />
        </div>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Completing Google sign-in...
        </p>
      </div>
    </div>
  );
}
