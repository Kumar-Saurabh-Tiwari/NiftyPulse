import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Moon,
  Sun,
  Search,
  BriefcaseBusiness,
  Settings2,
  X,
  Layout,
  Zap,
  Bell,
  UserRound,
  SlidersHorizontal,
  BrainCircuit,
  LogOut,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { api, ApiError, type AuthUser, type EmailPreferences } from '@/lib/api';
import { BrowserPushPanel } from '@/components/BrowserPushPanel';
import type { Theme } from '@/lib/types';

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
  user: AuthUser | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onUpdateProfile: (
    name: string,
    investingExperience: AuthUser['investingExperience']
  ) => Promise<void>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onOpenAnalyzer: () => void;
  onOpenDesk: () => void;
  onOpenSearch: () => void;
  onOpenFunds: () => void;
  fundPins: number[];
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  compactMode: boolean;
  onToggleCompactMode: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
}

type InvestingExperience = Exclude<AuthUser['investingExperience'], null>;

export function Header({
  theme,
  onToggleTheme,
  user,
  onOpenAuth,
  onLogout,
  onUpdateProfile,
  onChangePassword,
  onOpenAnalyzer,
  onOpenDesk,
  onOpenSearch,
  onOpenFunds,
  fundPins,
  autoRefresh,
  onToggleAutoRefresh,
  compactMode,
  onToggleCompactMode,
  reducedMotion,
  onToggleReducedMotion,
}: HeaderProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full">
      <div className="glass-card border-b border-t-0 border-x-0">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3 md:px-6">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <motion.div
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700"
            >
              <Activity className="h-5 w-5 text-white" />
              <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
            </motion.div>
            <div>
              <h1 className="font-display text-lg font-bold leading-tight tracking-tight md:text-xl">
                Nifty<span className="gradient-text-bull">Pulse</span>
              </h1>
              <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
                Indian Markets Live
              </p>
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2 md:gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenDesk}
              className="gap-1.5 px-2 text-xs font-semibold text-muted-foreground hover:text-foreground sm:px-3 sm:text-sm"
            >
              <BrainCircuit className="h-4 w-4 text-cyan-500" />
              <span className="hidden sm:inline">Desk</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenFunds}
              className="gap-1.5 px-2 text-xs font-semibold text-muted-foreground hover:text-foreground sm:px-3 sm:text-sm"
            >
              <BriefcaseBusiness className="h-4 w-4 text-emerald-500" />
              <span>Your Funds</span>
              {fundPins.length > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] text-white">
                  {fundPins.length}
                </span>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenSearch}
              className="glass-card gap-2 px-3 py-2 text-xs text-muted-foreground hover:text-foreground md:text-sm"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block">
                ⌘K
              </kbd>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={user ? () => setSettingsOpen(true) : onOpenAuth}
              className="px-3 text-xs font-semibold"
            >
              {user ? user.name.split(' ')[0] : 'Sign in'}
            </Button>

            <Badge
              variant="outline"
              className="hidden gap-1.5 border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-500 md:flex"
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              LIVE
            </Badge>

            <button
              type="button"
              aria-label="Open personalization settings"
              aria-expanded={settingsOpen}
              onClick={() => {
                setSettingsOpen((open) => !open);
              }}
              className={`glass-card flex h-9 w-9 items-center justify-center rounded-lg transition ${
                settingsOpen ? 'text-emerald-500 ring-1 ring-emerald-500/30' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Settings2 className="h-4 w-4" />
            </button>

            {/* Theme Toggle */}
            <motion.button
              onClick={onToggleTheme}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="glass-card relative flex h-9 w-9 items-center justify-center rounded-lg"
              aria-label="Toggle theme"
            >
              <AnimatePresence mode="wait" initial={false}>
                {theme === 'dark' ? (
                  <motion.div
                    key="moon"
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Moon className="h-4 w-4 text-emerald-500" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="sun"
                    initial={{ rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -90, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Sun className="h-4 w-4 text-amber-500" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>
      </div>
      <AnimatePresence>
        {settingsOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close personalization settings"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSettingsOpen(false)}
              className="fixed inset-0 z-40 cursor-default bg-slate-950/30 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '100%', opacity: 0.7 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0.7 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Personalization settings"
              className="liquid-glass-drawer fixed right-0 top-0 z-50 flex h-dvh w-full max-w-md transform-gpu flex-col overflow-hidden will-change-transform"
            >
              <div className="liquid-glass-orb liquid-glass-orb-one" />
              <div className="liquid-glass-orb liquid-glass-orb-two" />
              <div className="relative z-10 flex items-center justify-between border-b border-white/30 px-5 py-4 dark:border-white/10">
                <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                  <SlidersHorizontal className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-display text-base font-bold">Personalize NiftyPulse</p>
                  <p className="text-[10px] text-muted-foreground">{user ? 'Synced to your NiftyPulse account.' : 'Sign in to keep this desk on every device.'}</p>
                </div>
                </div>
                <button type="button" aria-label="Close settings" onClick={() => setSettingsOpen(false)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground">
                <X className="h-4 w-4" />
                </button>
              </div>
              <div className="relative z-10 flex-1 space-y-5 overflow-y-auto p-5">
                <section className="space-y-2">
                <p className="px-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Account</p>
                {user ? (
                  <AccountPanel key={user.id} user={user} onLogout={onLogout} onUpdateProfile={onUpdateProfile} onChangePassword={onChangePassword} />
                ) : (
                  <button type="button" onClick={() => { setSettingsOpen(false); onOpenAuth(); }} className="flex w-full items-center gap-3 rounded-xl border border-border/60 bg-muted/30 p-3 text-left">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-sky-500 text-white">
                      <UserRound className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold">Guest profile</span>
                      <span className="block text-[10px] text-muted-foreground">Sign in to sync your watchlist and journal</span>
                    </span>
                    <Badge variant="outline" className="text-[9px]">Sign in</Badge>
                  </button>
                )}
                </section>
                <section className="space-y-2">
                <p className="px-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Dashboard</p>
                <SettingRow icon={<Zap className="h-4 w-4 text-emerald-500" />} label="Automatic market refresh" description="Refresh live quotes every 30 seconds" enabled={autoRefresh} onToggle={onToggleAutoRefresh} />
                <SettingRow icon={<Layout className="h-4 w-4 text-sky-500" />} label="Compact dashboard" description="Use tighter spacing for more information" enabled={compactMode} onToggle={onToggleCompactMode} />
                <SettingRow icon={<Activity className="h-4 w-4 text-amber-500" />} label="Reduced motion" description="Minimize animated transitions and scrolling" enabled={reducedMotion} onToggle={onToggleReducedMotion} />
                </section>
                <section className="space-y-2">
                <p className="px-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Alerts</p>
                <ActionRow icon={<Bell className="h-4 w-4 text-violet-500" />} label="Price alerts" description="Create price levels in your decision desk" onClick={() => { setSettingsOpen(false); onOpenDesk(); }} />
                <EmailPreferencePanel user={user} onOpenAuth={onOpenAuth} />
                <BrowserPushPanel user={user} onOpenAuth={onOpenAuth} />
                </section>
                <section className="space-y-2">
                <p className="px-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Intelligence</p>
                <ActionRow
                  icon={<BrainCircuit className="h-4 w-4 text-cyan-500" />}
                  label="AI Market Analyzer"
                  description="Stress-test a buy or sell against the live snapshot"
                  onClick={() => {
                    setSettingsOpen(false);
                    onOpenAnalyzer();
                  }}
                />
                </section>
                <section className="space-y-2">
                <p className="px-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Appearance</p>
                <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/30 p-3">
                  <div><p className="text-xs font-semibold">Theme</p><p className="text-[10px] text-muted-foreground">Current theme: {theme}</p></div>
                  <button type="button" onClick={onToggleTheme} className="rounded-lg bg-background px-3 py-1.5 text-[10px] font-semibold capitalize shadow-sm">{theme === 'dark' ? 'Switch to light' : 'Switch to dark'}</button>
                </div>
                </section>
              </div>
              <div className="relative z-10 border-t border-white/30 px-5 py-3 text-center text-[10px] text-muted-foreground dark:border-white/10">
                NiftyPulse · Personal dashboard
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

    </header>
  );
}

function SettingRow({
  icon,
  label,
  description,
  enabled,
  onToggle,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button type="button" onClick={onToggle} className="flex w-full items-center gap-3 rounded-xl border border-border/60 bg-muted/30 p-3 text-left transition hover:border-emerald-500/30">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-background">{icon}</span>
      <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{label}</span><span className="block text-[10px] text-muted-foreground">{description}</span></span>
      <span className={`relative h-5 w-9 rounded-full transition ${enabled ? 'bg-emerald-500' : 'bg-muted-foreground/30'}`}><span className={`absolute top-1 h-3 w-3 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-5' : 'translate-x-1'}`} /></span>
    </button>
  );
}

function AccountPanel({
  user,
  onLogout,
  onUpdateProfile,
  onChangePassword,
}: {
  user: AuthUser;
  onLogout: () => void;
  onUpdateProfile: (
    name: string,
    investingExperience: AuthUser['investingExperience']
  ) => Promise<void>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}) {
  const [name, setName] = useState(user.name);
  const [investingExperience, setInvestingExperience] = useState<InvestingExperience | ''>(
    user.investingExperience ?? ''
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(false);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setPending(true);
    try {
      await onUpdateProfile(name.trim(), investingExperience || null);
      setNotice('Profile updated.');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not update your profile.');
    } finally {
      setPending(false);
    }
  };

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setPending(true);
    try {
      await onChangePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setNotice('Password changed.');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not change your password.');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-border/60 bg-muted/20 p-3">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-sky-500 font-display text-sm font-bold text-white">
          {user.name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold">{user.name}</p>
          <p className="truncate text-[10px] text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <form onSubmit={saveProfile} className="space-y-2">
        <label className="block text-[10px] font-semibold text-muted-foreground">
          Display name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          minLength={2}
          maxLength={60}
          className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
        />
        </label>
        <label className="block text-[10px] font-semibold text-muted-foreground">
          Investing experience <span className="font-normal">(optional)</span>
          <select
            value={investingExperience}
            onChange={(event) => setInvestingExperience(event.target.value as InvestingExperience | '')}
            className="mt-1 w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
          >
            <option value="">Not set</option>
            <option value="beginner">New to investing</option>
            <option value="intermediate">Some experience</option>
            <option value="advanced">Experienced</option>
          </select>
        </label>
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          Used to tailor AI explanations. It is not a measure of suitability or financial advice.
        </p>
        <button type="submit" disabled={pending} className="w-full rounded-lg border border-border px-3 py-2 text-xs font-semibold transition-colors hover:border-emerald-500/40 disabled:opacity-60">
          {pending ? 'Saving…' : 'Save profile'}
        </button>
      </form>
      <form onSubmit={savePassword} className="space-y-2 border-t border-border/60 pt-3">
        <input
          type="password"
          aria-label="Current password"
          autoComplete="current-password"
          placeholder="Current password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          required
          className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs"
        />
        <input
          type="password"
          aria-label="New password"
          autoComplete="new-password"
          placeholder="New password (at least 8 characters)"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          required
          minLength={8}
          className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs"
        />
        <button type="submit" disabled={pending} className="w-full rounded-lg border border-border px-3 py-2 text-xs font-semibold disabled:opacity-60">
          Change password
        </button>
      </form>
      {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
      {notice && <p role="status" className="text-xs text-emerald-600">{notice}</p>}
      <button type="button" onClick={onLogout} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-500/10">
        <LogOut className="h-4 w-4" />
        Sign out
      </button>
    </div>
  );
}

function ActionRow({
  icon,
  label,
  description,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 rounded-xl border border-border/60 bg-muted/30 p-3 text-left transition hover:border-emerald-500/30">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-background">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold">{label}</span>
        <span className="block text-[10px] text-muted-foreground">{description}</span>
      </span>
    </button>
  );
}

function EmailPreferencePanel({
  user,
  onOpenAuth,
}: {
  user: AuthUser | null;
  onOpenAuth: () => void;
}) {
  const [preferences, setPreferences] = useState<EmailPreferences | null>(null);
  const [emailConfigured, setEmailConfigured] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      setPreferences(null);
      setError('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    api<{ preferences: EmailPreferences; emailConfigured: boolean }>('/api/notifications/preferences')
      .then((result) => {
        if (cancelled) return;
        setPreferences(result.preferences);
        setEmailConfigured(result.emailConfigured);
      })
      .catch((caught) => {
        if (!cancelled) setError(caught instanceof ApiError ? caught.message : 'Could not load email settings.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const toggle = async (key: keyof EmailPreferences) => {
    if (!preferences || saving) return;
    const previous = preferences;
    const next = { ...previous, [key]: !previous[key] };
    setPreferences(next);
    setSaving(true);
    setError('');
    try {
      const result = await api<{ preferences: EmailPreferences }>('/api/notifications/preferences', {
        method: 'PUT',
        body: JSON.stringify(next),
      });
      setPreferences(result.preferences);
    } catch (caught) {
      setPreferences(previous);
      setError(caught instanceof ApiError ? caught.message : 'Could not save email settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <button type="button" onClick={onOpenAuth} className="w-full rounded-xl border border-dashed border-border/70 px-3 py-3 text-left text-[11px] text-muted-foreground transition hover:border-emerald-500/30 hover:text-foreground">
        Sign in to choose email alerts for price levels, market trends, and your pinned funds.
      </button>
    );
  }

  if (loading) {
    return <p className="px-3 py-2 text-[10px] text-muted-foreground">Loading your email preferences…</p>;
  }

  if (!preferences) {
    return <p role="alert" className="px-3 py-2 text-[10px] text-rose-600">{error || 'Email preferences could not be loaded.'}</p>;
  }

  return (
    <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
      <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">
        Choose which NiftyPulse updates arrive by email. Market and fund updates are sent in the weekday close digest.
      </p>
      <SettingRow
        icon={<Bell className="h-4 w-4 text-violet-500" />}
        label="Price-trigger emails"
        description="When a saved price level is crossed"
        enabled={preferences.priceAlerts}
        onToggle={() => void toggle('priceAlerts')}
      />
      <SettingRow
        icon={<Activity className="h-4 w-4 text-emerald-500" />}
        label="Market & watchlist digest"
        description="Trending stocks and your watched symbols"
        enabled={preferences.marketDigest}
        onToggle={() => void toggle('marketDigest')}
      />
      <SettingRow
        icon={<BriefcaseBusiness className="h-4 w-4 text-sky-500" />}
        label="Pinned fund updates"
        description="Latest NAV context for Your Funds"
        enabled={preferences.fundUpdates}
        onToggle={() => void toggle('fundUpdates')}
      />
      {!emailConfigured && (
        <p role="alert" className="px-1 text-[10px] text-amber-700">
          Email delivery is not configured on the backend.
        </p>
      )}
      {error && <p role="alert" className="px-1 text-[10px] text-rose-600">{error}</p>}
      {saving && <p role="status" className="px-1 text-[10px] text-muted-foreground">Saving…</p>}
    </div>
  );
}

