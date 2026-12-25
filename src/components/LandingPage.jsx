import { useState } from 'react';
import { CheckSquare } from 'lucide-react';
import { AuthModal } from './AuthModal';

export function LandingPage({
  onSignIn,
  onSignUp,
  onResendConfirmation,
  isSupabaseConfigured,
}) {
  const [authMode, setAuthMode] = useState(null);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#F4F9FF] text-[#1E3A5F]">
      {/* Subtle serene ambient sky glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-36 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-sky-200/30 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-[320px] w-[420px] rounded-full bg-blue-100/50 blur-3xl" />
      </div>

      {/* Header bar with brand on left and Login / Register side by side on top-right */}
      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CFE4FB] bg-white shadow-xs">
            <CheckSquare className="h-4 w-4 text-sky-600" strokeWidth={2.2} />
          </div>
          <span className="text-base font-semibold tracking-tight text-[#1E3A5F]">
            Daily Task
          </span>
        </div>

        <nav className="flex items-center gap-2.5" aria-label="Authentication">
          <button
            type="button"
            onClick={() => setAuthMode('login')}
            className="rounded-xl border border-[#C9E0F8] bg-white px-4 py-2 text-sm font-medium text-[#1E3A5F] shadow-2xs transition hover:border-sky-300 hover:bg-[#F0F7FF] focus:outline-none focus:ring-3 focus:ring-sky-100"
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setAuthMode('register')}
            className="rounded-xl border border-sky-600 bg-sky-600 px-4 py-2 text-sm font-medium text-white shadow-2xs transition hover:border-sky-700 hover:bg-sky-700 focus:outline-none focus:ring-3 focus:ring-sky-200"
          >
            Register
          </button>
        </nav>
      </header>

      {/* Centered relaxing quote */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-20 text-center">
        <div className="animate-fade-in-soft max-w-3xl">
          <div className="mx-auto mb-6 inline-flex items-center rounded-full border border-[#D4E6FA] bg-white/85 px-4 py-1 text-xs font-medium tracking-wide text-[#4C6B8A] shadow-2xs">
            Daily Task
          </div>

          <h1 className="font-serif text-3xl font-normal leading-[1.35] tracking-[-0.01em] text-[#1E3A5F] sm:text-5xl md:text-[3.35rem]">
            &ldquo;Make things easy, just by writing them&rdquo;
          </h1>

          <p className="mt-5 text-sm font-normal tracking-wide text-[#708BA6] sm:text-[15px]">
            made by Arpit
          </p>

          {!isSupabaseConfigured && (
            <div className="mx-auto mt-8 max-w-md rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs leading-relaxed text-amber-800">
              Supabase environment variables are not configured yet. Add{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                VITE_SUPABASE_URL
              </code>{' '}
              and{' '}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                VITE_SUPABASE_ANON_KEY
              </code>{' '}
              to your <code className="font-mono">.env</code> file to enable login and task sync.
            </div>
          )}
        </div>
      </main>

      {authMode && (
        <AuthModal
          mode={authMode}
          onClose={() => setAuthMode(null)}
          onSwitchMode={(nextMode) => setAuthMode(nextMode)}
          onSignIn={onSignIn}
          onSignUp={onSignUp}
          onResendConfirmation={onResendConfirmation}
        />
      )}
    </div>
  );
}
