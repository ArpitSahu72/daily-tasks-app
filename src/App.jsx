import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import { LandingPage } from './components/LandingPage';
import { Dashboard } from './components/Dashboard';
import { Toast } from './components/Toast';

export default function App() {
  const {
    user,
    loading,
    isSupabaseConfigured,
    signIn,
    signUp,
    resendConfirmation,
    signOut,
  } = useAuth();
  const [toast, setToast] = useState(null);

  const handleNotify = useCallback((nextToast) => {
    setToast(nextToast);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F4F9FF] text-[#5A7592]">
        <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
        <p className="text-sm font-medium">Preparing Daily Task…</p>
      </div>
    );
  }

  return (
    <>
      {user ? (
        <Dashboard user={user} onSignOut={signOut} onNotify={handleNotify} />
      ) : (
        <LandingPage
          onSignIn={signIn}
          onSignUp={signUp}
          onResendConfirmation={resendConfirmation}
          isSupabaseConfigured={isSupabaseConfigured}
        />
      )}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
