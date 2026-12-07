import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Eye, EyeOff, LoaderCircle, ShieldCheck, X } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export function AuthDialog() {
  const {
    authOpen,
    closeAuth,
    login,
    register,
    verifyEmail,
    resendVerification,
    requestLoginOtp,
    verifyLoginOtp,
  } = useAuth();
  const [screen, setScreen] = useState<'login' | 'register' | 'otp-request' | 'otp-verify' | 'verify-email'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [verificationResendAvailable, setVerificationResendAvailable] = useState(false);
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setVerificationResendAvailable(false);
    if (screen === 'register' && password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setPending(true);
    try {
      if (screen === 'login') {
        await login(email, password);
      } else if (screen === 'register') {
        await register(name, email, password);
        setScreen('verify-email');
        setCode('');
        setPassword('');
        setConfirm('');
        setNotice('We sent a 6-digit verification code to your email. It expires in 10 minutes.');
      } else if (screen === 'otp-request') {
        await requestLoginOtp(email);
        setScreen('otp-verify');
        setCode('');
        setNotice('If a verified account exists, a sign-in code has been sent. Check your inbox and spam folder.');
      } else if (screen === 'otp-verify') {
        await verifyLoginOtp(email, code);
      } else {
        await verifyEmail(email, code);
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not sign you in.');
      setVerificationResendAvailable(caught instanceof ApiError && caught.status === 403);
    } finally {
      setPending(false);
    }
  };

  const sendCodeAgain = async () => {
    setError('');
    setNotice('');
    setPending(true);
    try {
      if (screen === 'verify-email' || verificationResendAvailable) {
        await resendVerification(email);
        setScreen('verify-email');
        setNotice('If your account needs verification, a fresh code has been sent.');
      } else {
        await requestLoginOtp(email);
        setNotice('If a verified account exists, a fresh sign-in code has been sent.');
      }
      setCode('');
      setVerificationResendAvailable(false);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not send another code.');
    } finally {
      setPending(false);
    }
  };

  const codeEntry = screen === 'verify-email' || screen === 'otp-verify';
  const title = screen === 'register'
    ? 'Create your desk'
    : screen === 'verify-email'
      ? 'Verify your email'
      : screen === 'otp-request' || screen === 'otp-verify'
        ? 'Sign in with email'
        : 'Welcome back';

  return (
    <AnimatePresence>
      {authOpen && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 px-4 py-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeAuth}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
            className="grid max-h-[calc(100dvh-2rem)] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/15 bg-background shadow-2xl md:grid-cols-[0.9fr_1.1fr]"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative hidden flex-col justify-between bg-gradient-to-br from-emerald-600 via-emerald-700 to-slate-900 p-8 text-white md:flex">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                    <Activity className="h-4 w-4" />
                  </span>
                  <span className="font-display text-lg font-bold">NiftyPulse</span>
                </div>
                <h2 className="mt-8 font-display text-2xl font-bold leading-tight">
                  Remember why you bought it.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-emerald-50/85">
                  The dashboard stays open. Your watchlist, fund pins, trade journal, and price alerts follow the account instead of one browser.
                </p>
              </div>
              <ul className="space-y-3 text-sm text-emerald-50/90">
                <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> Write the thesis before the buy or sell.</li>
                <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> Ask the analyzer what would invalidate it.</li>
                <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> Keep the same desk on the next device.</li>
              </ul>
            </div>

            <div className="relative p-6 sm:p-8">
              <button
                type="button"
                aria-label="Close sign in"
                onClick={closeAuth}
                className="absolute right-4 top-4 rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">Decision desk</p>
              <h2 id="auth-title" className="mt-1 font-display text-2xl font-bold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {screen === 'register'
                  ? 'A free account saves your journal, alerts, and workspace.'
                  : screen === 'verify-email'
                    ? 'Enter the code from your NiftyPulse email to activate your account.'
                    : screen === 'otp-request' || screen === 'otp-verify'
                      ? 'Get a short-lived sign-in code sent to your verified email.'
                      : 'Sign in to sync this browser with your account.'}
              </p>

              {(screen === 'login' || screen === 'register') && (
                <div className="mt-5 grid grid-cols-2 rounded-xl bg-muted p-1 text-sm font-semibold">
                  <button type="button" onClick={() => { setScreen('login'); setError(''); setNotice(''); }} className={`rounded-lg px-3 py-2 ${screen === 'login' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}>Sign in</button>
                  <button type="button" onClick={() => { setScreen('register'); setError(''); setNotice(''); }} className={`rounded-lg px-3 py-2 ${screen === 'register' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}>Register</button>
                </div>
              )}

              <form onSubmit={submit} aria-busy={pending} className="mt-5 space-y-3">
                {screen === 'register' && (
                  <label className="block text-xs font-semibold">
                    Name
                    <input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none ring-emerald-500/40 focus:ring-2" />
                  </label>
                )}
                <label className="block text-xs font-semibold">
                  Email
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required readOnly={codeEntry} autoComplete="email" className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none ring-emerald-500/40 focus:ring-2 read-only:opacity-70" />
                </label>
                {(screen === 'login' || screen === 'register') && (
                <label className="block text-xs font-semibold">
                  Password
                  <span className="relative mt-1 block">
                    <input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={screen === 'register' ? 8 : 1} autoComplete={screen === 'login' ? 'current-password' : 'new-password'} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 pr-10 text-sm font-normal outline-none ring-emerald-500/40 focus:ring-2" />
                    <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </span>
                </label>
                )}
                {screen === 'register' && (
                  <label className="block text-xs font-semibold">
                    Confirm password
                    <input type={showPassword ? 'text' : 'password'} value={confirm} onChange={(event) => setConfirm(event.target.value)} required minLength={8} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none ring-emerald-500/40 focus:ring-2" />
                  </label>
                )}
                {codeEntry && (
                <label className="block text-xs font-semibold">
                  6-digit code
                  <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} required className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 font-mono text-lg tracking-[0.35em] outline-none ring-emerald-500/40 focus:ring-2" />
                </label>
                )}
                {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600">{error}</p>}
                {notice && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700">{notice}</p>}
                <button type="submit" disabled={pending} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-emerald-500 disabled:cursor-wait disabled:opacity-60">
                {pending
                  ? <><LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />Please wait…</>
                  : screen === 'register'
                    ? 'Create account'
                    : screen === 'verify-email'
                      ? 'Verify email'
                      : screen === 'otp-request'
                        ? 'Send sign-in code'
                        : screen === 'otp-verify'
                          ? 'Verify and sign in'
                          : 'Sign in'}
                </button>
              </form>
              {screen === 'login' && (
                <button type="button" onClick={() => { setScreen('otp-request'); setError(''); setNotice(''); }} className="mt-3 w-full rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground">
                Use a one-time email code
                </button>
              )}
              {(screen === 'verify-email' || screen === 'otp-verify' || verificationResendAvailable) && (
                <button type="button" onClick={sendCodeAgain} disabled={pending} className="mt-3 w-full rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground disabled:opacity-60">
                Resend code
                </button>
              )}
              {screen !== 'login' && screen !== 'register' && (
                <button type="button" onClick={() => { setScreen('login'); setError(''); setNotice(''); setCode(''); }} className="mt-3 w-full text-center text-xs font-semibold text-muted-foreground hover:text-foreground">
                Back to sign in
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
