import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';

export function AuthModal({
  mode,
  onClose,
  onSwitchMode,
  onSignIn,
  onSignUp,
  onResendConfirmation,
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const nameInputRef = useRef(null);
  const isRegister = mode === 'register';

  useEffect(() => {
    setError('');
    setNotice('');
    setNeedsConfirmation(false);
    nameInputRef.current?.focus();
  }, [mode]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function handleResendConfirmation() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !onResendConfirmation) return;

    setResending(true);
    setError('');
    try {
      const { error: resendError } = await onResendConfirmation(trimmedEmail);
      if (resendError) {
        setError(resendError.message || 'Could not resend confirmation email.');
        return;
      }
      setNeedsConfirmation(false);
      setNotice('Confirmation email sent! Please check your inbox and spam folder.');
    } catch (unexpected) {
      setError(unexpected?.message || 'Could not resend confirmation email.');
    } finally {
      setResending(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setNeedsConfirmation(false);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    if (isRegister && password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        const { data, error: signUpError } = await onSignUp(trimmedEmail, password, trimmedName);
        if (signUpError) {
          setError(signUpError.message || 'Unable to create your account. Please try again.');
          return;
        }
        if (data?.session) {
          onClose();
        } else {
          setNotice('Check your mail box, A confirmation email has been sent');
          setPassword('');
        }
      } else {
        const { error: signInError } = await onSignIn(trimmedEmail, password, trimmedName);
        if (signInError) {
          const message = signInError.message || 'Invalid email or password. Please try again.';
          if (/email not confirmed/i.test(message)) {
            setNeedsConfirmation(true);
            setError(
              'Email not confirmed. Click the confirmation link sent to your inbox (or disable email confirmation in Supabase Auth settings).'
            );
          } else {
            setError(message);
          }
          return;
        }
        onClose();
      }
    } catch (unexpected) {
      setError(unexpected?.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E3A5F]/20 px-4 backdrop-blur-[3px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="animate-modal-in relative w-full max-w-md rounded-2xl border border-[#CFE4FB] bg-white p-7 shadow-[0_20px_60px_-24px_rgba(30,58,95,0.22)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-[#F0F7FF] hover:text-[#1E3A5F]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-6">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-sky-600/90">
            Daily Task
          </p>
          <h2 id="auth-modal-title" className="mt-1.5 text-2xl font-semibold text-[#1E3A5F]">
            {isRegister ? 'Create your account' : 'Welcome back'}
          </h2>
          <p className="mt-1 text-sm text-[#5A7592]">
            {isRegister
              ? 'Start keeping your day calm, written down, and organized.'
              : 'Sign in to pick up right where you left off.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-[#355477]">
              Name
            </label>
            <input
              ref={nameInputRef}
              id="auth-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-[#D4E6FA] bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#1E3A5F] placeholder-[#94ACC4] outline-none transition focus:border-sky-400 focus:bg-white focus:ring-3 focus:ring-sky-100"
            />
          </div>

          <div>
            <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-[#355477]">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#D4E6FA] bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#1E3A5F] placeholder-[#94ACC4] outline-none transition focus:border-sky-400 focus:bg-white focus:ring-3 focus:ring-sky-100"
              required
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1.5 block text-xs font-medium text-[#355477]"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={isRegister ? 'At least 6 characters' : 'Enter your password'}
              className="w-full rounded-xl border border-[#D4E6FA] bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#1E3A5F] placeholder-[#94ACC4] outline-none transition focus:border-sky-400 focus:bg-white focus:ring-3 focus:ring-sky-100"
              required
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <div className="space-y-1.5">
                <p>{error}</p>
                {needsConfirmation && onResendConfirmation && (
                  <button
                    type="button"
                    onClick={handleResendConfirmation}
                    disabled={resending}
                    className="inline-flex items-center gap-1 font-semibold text-rose-800 underline underline-offset-2 transition hover:text-rose-950 disabled:opacity-60"
                  >
                    {resending && <Loader2 className="h-3 w-3 animate-spin" />}
                    Resend confirmation email
                  </button>
                )}
              </div>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-[#1E3A5F]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
              <span>{notice}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-sky-700 focus:outline-none focus:ring-3 focus:ring-sky-200 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isRegister ? 'Register' : 'Login'}
          </button>
        </form>

        <div className="mt-5 border-t border-[#E6F0FC] pt-4 text-center text-xs text-[#647E9A]">
          {isRegister ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => onSwitchMode('login')}
                className="font-semibold text-sky-600 transition-colors hover:text-sky-800"
              >
                Login
              </button>
            </>
          ) : (
            <>
              New to Daily Task?{' '}
              <button
                type="button"
                onClick={() => onSwitchMode('register')}
                className="font-semibold text-sky-600 transition-colors hover:text-sky-800"
              >
                Register
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
