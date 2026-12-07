import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Eye, EyeOff, ShieldCheck, X } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export function AuthDialog() {
  const { authOpen, closeAuth, login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (mode === 'register' && password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setPending(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(name, email, password);
      setPassword('');
      setConfirm('');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not sign you in.');
    } finally {
      setPending(false);
    }
  };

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
            className="grid w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-background shadow-2xl md:grid-cols-[0.9fr_1.1fr]"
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
              <h2 id="auth-title" className="mt-1 font-display text-2xl font-bold">
                {mode === 'login' ? 'Welcome back' : 'Create your desk'}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {mode === 'login' ? 'Sign in to sync this browser with your account.' : 'A free account saves the journal and alerts.'}
              </p>

              <div className="mt-5 grid grid-cols-2 rounded-xl bg-muted p-1 text-sm font-semibold">
                <button type="button" onClick={() => { setMode('login'); setError(''); }} className={`rounded-lg px-3 py-2 ${mode === 'login' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}>Sign in</button>
                <button type="button" onClick={() => { setMode('register'); setError(''); }} className={`rounded-lg px-3 py-2 ${mode === 'register' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}>Register</button>
              </div>

              <form onSubmit={submit} className="mt-5 space-y-3">
                {mode === 'register' && (
                  <label className="block text-xs font-semibold">
                    Name
                    <input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none ring-emerald-500/40 focus:ring-2" />
                  </label>
                )}
                <label className="block text-xs font-semibold">
                  Email
                  <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none ring-emerald-500/40 focus:ring-2" />
                </label>
                <label className="block text-xs font-semibold">
                  Password
                  <span className="relative mt-1 block">
                    <input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={mode === 'register' ? 8 : 1} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 pr-10 text-sm font-normal outline-none ring-emerald-500/40 focus:ring-2" />
                    <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </span>
                </label>
                {mode === 'register' && (
                  <label className="block text-xs font-semibold">
                    Confirm password
                    <input type={showPassword ? 'text' : 'password'} value={confirm} onChange={(event) => setConfirm(event.target.value)} required minLength={8} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none ring-emerald-500/40 focus:ring-2" />
                  </label>
                )}
                {error && <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600">{error}</p>}
                <button type="submit" disabled={pending} className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60">
                  {pending ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
                </button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
