import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BrainCircuit, LoaderCircle, ShieldCheck, X } from 'lucide-react';
import { api, ApiError, type AnalysisRecord } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { IndexData, StockData } from '@/lib/types';

export interface AnalyzerPrefill {
  symbol: string;
  side: 'buy' | 'sell' | 'review';
  thesis: string;
}

interface AiAnalyzerDialogProps {
  open: boolean;
  onClose: () => void;
  prefill: AnalyzerPrefill | null;
  indices: IndexData[];
  stocks: StockData[];
}

const stanceClass: Record<AnalysisRecord['result']['stance'], string> = {
  bullish: 'text-emerald-600 bg-emerald-500/10',
  bearish: 'text-rose-600 bg-rose-500/10',
  cautious: 'text-amber-600 bg-amber-500/10',
  neutral: 'text-sky-600 bg-sky-500/10',
};

export function AiAnalyzerDialog({ open, onClose, prefill, indices, stocks }: AiAnalyzerDialogProps) {
  const { user, openAuth } = useAuth();
  const [symbol, setSymbol] = useState(prefill?.symbol || 'NIFTY 50');
  const [side, setSide] = useState<AnalyzerPrefill['side']>(prefill?.side || 'review');
  const [thesis, setThesis] = useState(prefill?.thesis || '');
  const [analysis, setAnalysis] = useState<AnalysisRecord | null>(null);
  const [history, setHistory] = useState<AnalysisRecord[]>([]);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const instruments = useMemo(() => [...indices, ...stocks], [indices, stocks]);

  useEffect(() => {
    if (!open) return;
    setSymbol(prefill?.symbol || instruments[0]?.symbol || 'NIFTY 50');
    setSide(prefill?.side || 'review');
    setThesis(prefill?.thesis || '');
    setAnalysis(null);
    setError('');
  }, [open, prefill, instruments]);

  useEffect(() => {
    if (!open || !user) return;
    api<{ analyses: AnalysisRecord[] }>('/api/ai/history')
      .then((result) => setHistory(result.analyses))
      .catch(() => setHistory([]));
  }, [open, user, analysis?.id]);

  const run = async (event: FormEvent) => {
    event.preventDefault();
    if (!user) {
      openAuth();
      return;
    }
    const instrument = instruments.find((item) => item.symbol === symbol);
    setPending(true);
    setError('');
    try {
      const result = await api<{ analysis: AnalysisRecord }>('/api/ai/analyze', {
        method: 'POST',
        body: JSON.stringify({
          symbol,
          name: instrument?.name || symbol,
          side,
          thesis,
          snapshot: {
            price: instrument?.price ?? null,
            change: instrument?.change ?? null,
            changePercent: instrument?.changePercent ?? null,
            volume: instrument?.volume ?? null,
            prevClose: instrument?.prevClose ?? null,
            dayHigh: 'dayHigh' in (instrument || {}) ? (instrument as IndexData).dayHigh : null,
            dayLow: 'dayLow' in (instrument || {}) ? (instrument as IndexData).dayLow : null,
            sector: instrument && 'sector' in instrument ? instrument.sector : null,
          },
        }),
      });
      setAnalysis(result.analysis);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'The analyzer could not finish.');
    } finally {
      setPending(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[65] flex items-end justify-center bg-slate-950/50 p-3 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-analyzer-title"
            className="glass-card max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-3xl p-5 sm:p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-500">
                  <BrainCircuit className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="ai-analyzer-title" className="font-display text-lg font-bold">AI market analyzer</h2>
                  <p className="text-xs text-muted-foreground">Context for a buy, a sell, or a review. It does not place orders.</p>
                </div>
              </div>
              <button type="button" aria-label="Close analyzer" onClick={onClose} className="rounded-lg p-2 text-muted-foreground hover:bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={run} className="mt-5 grid gap-3 sm:grid-cols-4">
              <label className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground sm:col-span-2">
                Symbol
                <select value={symbol} onChange={(event) => setSymbol(event.target.value)} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-normal normal-case tracking-normal text-foreground">
                  {instruments.map((item) => (
                    <option key={`${item.symbol}-${'sector' in item ? 'stock' : 'index'}`} value={item.symbol}>{item.symbol}</option>
                  ))}
                </select>
              </label>
              <label className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Intent
                <select value={side} onChange={(event) => setSide(event.target.value as AnalyzerPrefill['side'])} className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-normal normal-case tracking-normal text-foreground">
                  <option value="buy">Before I buy</option>
                  <option value="sell">Before I sell</option>
                  <option value="review">Review an open idea</option>
                </select>
              </label>
              <button type="submit" disabled={pending} className="mt-auto inline-flex h-[38px] items-center justify-center gap-2 rounded-xl bg-cyan-600 px-3 text-sm font-semibold text-white disabled:opacity-60">
                {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <BrainCircuit className="h-4 w-4" />}
                {user ? 'Analyze' : 'Sign in'}
              </button>
              <label className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground sm:col-span-4">
                Your thesis
                <textarea value={thesis} onChange={(event) => setThesis(event.target.value)} rows={2} maxLength={1000} placeholder="Optional. The note you would want to reread after the trade." className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-normal normal-case tracking-normal text-foreground" />
              </label>
            </form>
            {error && <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-600">{error}</p>}

            {analysis && (
              <div className="mt-5 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${stanceClass[analysis.result.stance]}`}>{analysis.result.stance}</span>
                  <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold uppercase">{analysis.provider === 'gemini' ? 'Gemini' : 'Rules fallback'}</span>
                  <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold uppercase">{analysis.result.confidence} confidence</span>
                  {analysis.cached && <span className="text-[10px] text-muted-foreground">Reused a reading from the last 15 minutes</span>}
                </div>
                <h3 className="font-display text-base font-bold">{analysis.result.headline}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{analysis.result.summary}</p>
                <div className="grid gap-3 md:grid-cols-2">
                  <NoteList title="If you are buying" items={analysis.result.ifBuying} />
                  <NoteList title="If you are selling" items={analysis.result.ifSelling} />
                  <NoteList title="Risks in this snapshot" items={analysis.result.risks} />
                  <NoteList title="What would change the view" items={analysis.result.whatWouldChangeTheView} />
                </div>
                <p className="flex gap-2 text-[11px] leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {analysis.result.disclaimer} {analysis.result.confidenceReason}
                </p>
              </div>
            )}

            {history.length > 0 && (
              <div className="mt-5 border-t border-border/60 pt-4">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Recent readings</p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {history.map((item) => (
                    <button key={item.id} type="button" onClick={() => setAnalysis(item)} className="min-w-[9rem] rounded-xl border border-border px-3 py-2 text-left">
                      <span className="block text-xs font-bold">{item.symbol}</span>
                      <span className="block text-[10px] uppercase text-muted-foreground">{item.side} · {item.result.stance}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

function NoteList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
      <p className="text-xs font-semibold">{title}</p>
      <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
