import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { ApiError, type AuthUser } from '@/lib/api';
import {
  browserPushSupported,
  disableBrowserPush,
  enableBrowserPush,
  getBrowserPushSettings,
} from '@/lib/browserPush';

interface PushSettings {
  enabled: boolean;
  configured: boolean;
  subscriptions: number;
}

export function BrowserPushPanel({
  user,
  onOpenAuth,
}: {
  user: AuthUser | null;
  onOpenAuth: () => void;
}) {
  const [settings, setSettings] = useState<PushSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const userId = user?.id;
  const supported = browserPushSupported();

  useEffect(() => {
    if (!userId) {
      setSettings(null);
      setError('');
      return;
    }
    let cancelled = false;
    setLoading(true);
    getBrowserPushSettings()
      .then((result) => {
        if (!cancelled) setSettings(result);
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(caught instanceof ApiError ? caught.message : 'Could not load browser notification settings.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const toggle = async () => {
    if (!settings || saving) return;
    setSaving(true);
    setError('');
    try {
      if (settings.enabled) {
        await disableBrowserPush();
      } else {
        await enableBrowserPush();
      }
      setSettings(await getBrowserPushSettings());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update browser notifications.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <button type="button" onClick={onOpenAuth} className="w-full rounded-xl border border-dashed border-border/70 px-3 py-3 text-left text-[11px] text-muted-foreground transition hover:border-emerald-500/30 hover:text-foreground">
        Sign in to enable browser notifications for your price alerts.
      </button>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-3">
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background text-violet-500">
          <Bell className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold">Browser price alerts</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
            Get a popup when a saved price level is crossed, even with NiftyPulse closed. Background checks run every five minutes during NSE market hours.
          </p>
        </div>
      </div>
      {loading ? (
        <p className="px-1 text-[10px] text-muted-foreground">Loading browser notification settings…</p>
      ) : settings ? (
        <button
          type="button"
          role="switch"
          aria-checked={settings.enabled}
          aria-label="Browser price notifications"
          disabled={saving || !supported || !settings.configured || (!settings.enabled && Notification.permission === 'denied')}
          onClick={() => void toggle()}
          className="flex w-full items-center justify-between rounded-xl border border-border/60 bg-background/70 p-3 text-left transition-colors hover:border-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>
            <span className="block text-xs font-semibold">
              {saving ? 'Updating…' : settings.enabled ? 'Notifications enabled' : 'Enable browser notifications'}
            </span>
            <span className="mt-0.5 block text-[10px] text-muted-foreground">
              {settings.enabled
                ? `${settings.subscriptions} browser${settings.subscriptions === 1 ? '' : 's'} subscribed`
                : 'Permission is requested only after you enable this'}
            </span>
          </span>
          <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${settings.enabled ? 'bg-emerald-500' : 'bg-muted-foreground/30'}`}>
            <span className={`absolute top-1 h-3 w-3 rounded-full bg-white shadow transition-transform ${settings.enabled ? 'translate-x-5' : 'translate-x-1'}`} />
          </span>
        </button>
      ) : (
        <p role="alert" className="px-1 text-[10px] text-rose-600">{error || 'Browser notification settings could not be loaded.'}</p>
      )}
      {!supported && (
        <p className="px-1 text-[10px] text-amber-700">This browser does not support background push notifications.</p>
      )}
      {settings && !settings.configured && (
        <p className="px-1 text-[10px] text-amber-700">Push delivery is not configured on the backend yet.</p>
      )}
      {supported && Notification.permission === 'denied' && (
        <p className="px-1 text-[10px] text-amber-700">Notifications are blocked in this browser. Allow them in site settings to enable alerts.</p>
      )}
      {error && settings && <p role="alert" className="px-1 text-[10px] text-rose-600">{error}</p>}
    </div>
  );
}
