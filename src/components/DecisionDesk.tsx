import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Bell, BookOpen, BrainCircuit, LoaderCircle } from 'lucide-react';
import { api, ApiError, type JournalEntry, type PriceAlert } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { IndexData, StockData } from '@/lib/types';

interface DecisionDeskProps {
  activeSymbol: string;
  indices: IndexData[];
  stocks: StockData[];
  onAnalyze: (prefill: { symbol: string; side: 'buy' | 'sell' | 'review'; thesis: string }) => void;
}

const emptyJournal = {
  symbol: '',
  side: 'buy' as 'buy' | 'sell',
  quantity: '',
  price: '',
  thesis: '',
  target: '',
  stop: '',
};

export function DecisionDesk({ activeSymbol, indices, stocks, onAnalyze }: DecisionDeskProps) {
  const { user, openAuth } = useAuth();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [form, setForm] = useState({ ...emptyJournal, symbol: activeSymbol });
  const [alertForm, setAlertForm] = useState({
    symbol: activeSymbol,
    condition: 'above' as 'above' | 'below',
    targetPrice: '',
    note: '',
    notifyByEmail: true,
    notifyByPush: true,
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(false);

  const symbols = useMemo(() => {
    const names = new Map<string, string>();
    indices.forEach((item) => names.set(item.symbol, item.name));
    stocks.forEach((item) => names.set(item.symbol, item.name));
    return [...names.entries()];
  }, [indices, stocks]);

  const load = async () => {
    const [journal, alertList] = await Promise.all([
      api<{ entries: JournalEntry[] }>('/api/journal'),
      api<{ alerts: PriceAlert[] }>('/api/alerts'),
    ]);
    setEntries(journal.entries);
    setAlerts(alertList.alerts);
  };

  useEffect(() => {
    if (!user) {
      setEntries([]);
      setAlerts([]);
      return;
    }
    load().catch((caught) => setError(caught instanceof ApiError ? caught.message : 'Could not load the desk.'));
  }, [user]);

  useEffect(() => {
    if (!user || symbols.length === 0) return;
    const quotes = symbols.map(([symbol]) => {
      const instrument = stocks.find((item) => item.symbol === symbol) ?? indices.find((item) => item.symbol === symbol);
      return instrument ? { symbol, price: instrument.price } : null;
    }).filter((quote): quote is { symbol: string; price: number } => quote != null && quote.price > 0);

    if (quotes.length === 0) return;
    const handle = window.setTimeout(() => {
      api<{ triggered: PriceAlert[]; emailFailures: number; pushFailures: number }>('/api/alerts/check', {
        method: 'POST',
        body: JSON.stringify({ quotes }),
      })
        .then((result) => {
          if (result.triggered.length === 0) return;
          const alertsHit = result.triggered.map((alert) => `${alert.symbol} ${alert.condition} ${alert.targetPrice}`).join(', ');
          setNotice(`${alertsHit}${result.emailFailures ? ` · ${result.emailFailures} email(s) could not be delivered` : ''}${result.pushFailures ? ` · ${result.pushFailures} browser notification(s) could not be delivered` : ''}`);
          return load();
        })
        .catch(() => {
          /* A missed alert check can run on the next quote refresh. */
        });
    }, 600);
    return () => window.clearTimeout(handle);
  }, [user, indices, stocks, symbols]);

  const quoteFor = (symbol: string) =>
    stocks.find((item) => item.symbol === symbol) ?? indices.find((item) => item.symbol === symbol);

  const saveJournal = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) {
      openAuth();
      return;
    }
    setPending(true);
    setError('');
    try {
      const instrument = quoteFor(form.symbol.trim().toUpperCase());
      await api('/api/journal', {
        method: 'POST',
        body: JSON.stringify({
          symbol: form.symbol,
          name: instrument?.name || '',
          side: form.side,
          quantity: Number(form.quantity),
          price: Number(form.price),
          thesis: form.thesis,
          target: form.target ? Number(form.target) : null,
          stop: form.stop ? Number(form.stop) : null,
        }),
      });
      setForm({ ...emptyJournal, symbol: form.symbol, side: form.side });
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not save the journal entry.');
    } finally {
      setPending(false);
    }
  };

  const closeEntry = async (entry: JournalEntry) => {
    const live = quoteFor(entry.symbol);
    await api(`/api/journal/${entry.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'closed',
        closedPrice: live?.price ?? entry.price,
        outcomeNote: 'Closed from the decision desk.',
      }),
    });
    await load();
  };

  const removeEntry = async (id: string) => {
    await api(`/api/journal/${id}`, { method: 'DELETE' });
    await load();
  };

  const saveAlert = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) {
      openAuth();
      return;
    }
    setError('');
    try {
      await api('/api/alerts', {
        method: 'POST',
        body: JSON.stringify({
          symbol: alertForm.symbol,
          condition: alertForm.condition,
          targetPrice: Number(alertForm.targetPrice),
          note: alertForm.note,
          notifyByEmail: alertForm.notifyByEmail,
          notifyByPush: alertForm.notifyByPush,
        }),
      });
      setAlertForm({ ...alertForm, targetPrice: '', note: '' });
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not save the alert.');
    }
  };

  return (
    <section id="decision-desk" className="scroll-mt-24">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">Decision desk</p>
          <h2 className="font-display text-lg font-bold">Write the trade before you take it</h2>
        </div>
        {!user && (
          <button type="button" onClick={openAuth} className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white">
            Sign in to save
          </button>
        )}
      </div>

      {notice && (
        <p className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
          Alert hit: {notice}
        </p>
      )}
      {error && <p className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-5">
        <form onSubmit={saveJournal} className="glass-card space-y-3 rounded-2xl p-4 lg:col-span-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <BookOpen className="h-4 w-4 text-emerald-500" /> Journal entry
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Symbol">
              <input list="desk-symbols" value={form.symbol} onChange={(event) => setForm({ ...form, symbol: event.target.value.toUpperCase() })} required className={fieldClass} />
            </Field>
            <Field label="Side">
              <select value={form.side} onChange={(event) => setForm({ ...form, side: event.target.value as 'buy' | 'sell' })} className={fieldClass}>
                <option value="buy">Buy</option>
                <option value="sell">Sell</option>
              </select>
            </Field>
            <Field label="Quantity">
              <input inputMode="decimal" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} required className={fieldClass} />
            </Field>
            <Field label="Price">
              <input inputMode="decimal" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required className={fieldClass} />
            </Field>
            <Field label="Target">
              <input inputMode="decimal" value={form.target} onChange={(event) => setForm({ ...form, target: event.target.value })} className={fieldClass} />
            </Field>
            <Field label="Stop">
              <input inputMode="decimal" value={form.stop} onChange={(event) => setForm({ ...form, stop: event.target.value })} className={fieldClass} />
            </Field>
          </div>
          <Field label="Why this trade exists">
            <textarea value={form.thesis} onChange={(event) => setForm({ ...form, thesis: event.target.value })} rows={3} maxLength={1000} placeholder="One sentence you can check later." className={fieldClass} />
          </Field>
          <button type="submit" disabled={pending} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {pending && <LoaderCircle className="h-4 w-4 animate-spin" />}
            Save to journal
          </button>
        </form>

        <div className="glass-card rounded-2xl p-4 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold">Open ideas</p>
            <span className="text-[10px] text-muted-foreground">{entries.filter((entry) => entry.status === 'open').length} open</span>
          </div>
          <div className="max-h-[28rem] space-y-2 overflow-y-auto pr-1">
            {entries.length === 0 && (
              <p className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
                {user ? 'No journal entries yet. Record the next buy or sell before you place it.' : 'Sign in and the journal stays with the account.'}
              </p>
            )}
            {entries.map((entry) => (
              <article key={entry.id} className="rounded-xl border border-border/70 bg-muted/20 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold">{entry.symbol}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${entry.side === 'buy' ? 'bg-emerald-500/15 text-emerald-600' : 'bg-rose-500/15 text-rose-600'}`}>{entry.side}</span>
                  <span className="text-[10px] uppercase text-muted-foreground">{entry.status}</span>
                  <span className="ml-auto font-mono text-xs">{entry.quantity} @ {entry.price}</span>
                </div>
                {entry.thesis && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{entry.thesis}</p>}
                <p className="mt-1 text-[10px] text-muted-foreground">
                  {entry.target != null ? `Target ${entry.target}` : 'No target'} · {entry.stop != null ? `Stop ${entry.stop}` : 'No stop'}
                  {entry.status === 'closed' && entry.closedPrice != null ? ` · Closed ${entry.closedPrice}` : ''}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" onClick={() => onAnalyze({ symbol: entry.symbol, side: entry.side, thesis: entry.thesis })} className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 px-2 py-1 text-[10px] font-semibold text-cyan-600">
                    <BrainCircuit className="h-3 w-3" /> Analyze
                  </button>
                  {entry.status === 'open' && (
                    <button type="button" onClick={() => closeEntry(entry).catch((caught) => setError(caught instanceof ApiError ? caught.message : 'Could not close the entry.'))} className="rounded-lg border border-border px-2 py-1 text-[10px] font-semibold">
                      Mark closed
                    </button>
                  )}
                  <button type="button" onClick={() => removeEntry(entry.id).catch((caught) => setError(caught instanceof ApiError ? caught.message : 'Could not delete the entry.'))} className="rounded-lg px-2 py-1 text-[10px] font-semibold text-rose-600">
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      <form onSubmit={saveAlert} className="glass-card mt-4 rounded-2xl p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <Bell className="h-4 w-4 text-violet-500" /> Price alerts
          <span className="text-[10px] font-normal text-muted-foreground">Live checks while open; background checks run every 5 minutes during NSE hours.</span>
        </div>
        <div className="grid gap-2 md:grid-cols-4">
          <input list="desk-symbols" value={alertForm.symbol} onChange={(event) => setAlertForm({ ...alertForm, symbol: event.target.value.toUpperCase() })} required className={fieldClass} />
          <select value={alertForm.condition} onChange={(event) => setAlertForm({ ...alertForm, condition: event.target.value as 'above' | 'below' })} className={fieldClass}>
            <option value="above">Crosses above</option>
            <option value="below">Crosses below</option>
          </select>
          <input inputMode="decimal" placeholder="Price" value={alertForm.targetPrice} onChange={(event) => setAlertForm({ ...alertForm, targetPrice: event.target.value })} required className={fieldClass} />
          <button type="submit" className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white dark:bg-white dark:text-slate-900">Add alert</button>
        </div>
        <label className="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={alertForm.notifyByEmail}
            onChange={(event) => setAlertForm({ ...alertForm, notifyByEmail: event.target.checked })}
            className="h-4 w-4 accent-violet-600"
          />
          Email me when this alert is triggered
        </label>
        <label className="ml-4 mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={alertForm.notifyByPush}
            onChange={(event) => setAlertForm({ ...alertForm, notifyByPush: event.target.checked })}
            className="h-4 w-4 accent-violet-600"
          />
          Send browser popup when triggered
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          {alerts.map((alert) => (
            <span key={alert.id} className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] ${alert.active ? 'border-violet-500/30' : 'border-border text-muted-foreground'}`}>
              {alert.symbol} {alert.condition} {alert.targetPrice}
              {alert.active ? '' : ' · hit'}
              {!alert.active && alert.notifyByEmail && alert.emailDeliveryStatus === 'sent' && <span className="text-emerald-600">· email sent</span>}
              {!alert.active && alert.notifyByEmail && alert.emailDeliveryStatus === 'failed' && <span className="text-rose-600">· email failed</span>}
              {!alert.active && alert.notifyByPush && alert.pushDeliveryStatus === 'sent' && <span className="text-emerald-600">· browser alert sent</span>}
              {!alert.active && alert.notifyByPush && ['failed', 'partial'].includes(alert.pushDeliveryStatus) && <span className="text-rose-600">· browser alert failed</span>}
              <button type="button" aria-label={`Remove ${alert.symbol} alert`} onClick={() => api(`/api/alerts/${alert.id}`, { method: 'DELETE' }).then(load).catch((caught) => setError(caught instanceof ApiError ? caught.message : 'Could not remove the alert.'))} className="text-muted-foreground">×</button>
            </span>
          ))}
        </div>
      </form>
      <datalist id="desk-symbols">
        {symbols.map(([symbol, name]) => (
          <option key={symbol} value={symbol}>{name}</option>
        ))}
      </datalist>
    </section>
  );
}

const fieldClass = 'w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none ring-emerald-500/30 focus:ring-2';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
      {label}
      <span className="mt-1 block font-normal normal-case tracking-normal text-foreground">{children}</span>
    </label>
  );
}
