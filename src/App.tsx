import './App.css';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { Pin } from 'lucide-react';
import { Header } from '@/components/Header';
import { AuthDialog } from '@/components/AuthDialog';
import { AiAnalyzerDialog, type AnalyzerPrefill } from '@/components/AiAnalyzerDialog';
import { DecisionDesk } from '@/components/DecisionDesk';
import { TickerTape } from '@/components/TickerTape';
import { MarketOverviewCard } from '@/components/MarketOverviewCard';
import { IndexChart } from '@/components/IndexChart';
import { TopMovers } from '@/components/TopMovers';
import { SectoralHeatmap } from '@/components/SectoralHeatmap';
import { Watchlist, type WatchlistItem } from '@/components/Watchlist';
import { SearchModal } from '@/components/SearchModal';
import { DashboardPlaceholder } from '@/components/DashboardPlaceholder';
import { MarketNewsPanel } from '@/components/MarketNewsPanel';
import { TRADE_IDEAS, FundPinnedRail, TradeIdeas, type TradeIdea } from '@/components/TradeIdeas';
import { FundDetails } from '@/components/FundDetails';
import { useTheme } from '@/hooks/useTheme';
import { useMarketData, useFormatPrice } from '@/hooks/useMarketData';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useWorkspaceSync } from '@/hooks/useWorkspaceSync';
import { useAuth } from '@/context/AuthContext';
import type { WorkspaceResponse } from '@/lib/api';
import type { IndexData } from '@/lib/types';

const DEFAULT_PINS: string[] = ['NIFTY 50', 'NIFTY BANK'];
const DEFAULT_WATCHLIST: WatchlistItem[] = [
  { symbol: 'NIFTY 50', type: 'index' },
  { symbol: 'NIFTY BANK', type: 'index' },
  { symbol: 'RELIANCE', type: 'stock' },
  { symbol: 'TCS', type: 'stock' },
  { symbol: 'HDFCBANK', type: 'stock' },
];

function resolveHeroSymbols(pins: string[]): string[] {
  if (pins.length >= 2) return pins;
  if (pins.length === 1) {
    const fill = DEFAULT_PINS.find((symbol) => symbol !== pins[0]) ?? DEFAULT_PINS[0];
    return [pins[0], fill];
  }
  return DEFAULT_PINS;
}

function App() {
  const { theme, toggleTheme, setTheme } = useTheme();
  const { user, openAuth, logout, updateName, changePassword } = useAuth();
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [analyzerOpen, setAnalyzerOpen] = useState(false);
  const [analyzerPrefill, setAnalyzerPrefill] = useState<AnalyzerPrefill | null>(null);
  const {
    indices,
    stocks,
    sectors,
    lastTick,
    source,
    loading,
    error,
    updatedAt,
    refresh,
  } = useMarketData(autoRefresh ? 30_000 : null);
  const [pins, setPins] = useLocalStorage<string[]>('niftypulse-pins', DEFAULT_PINS);
  const [watchlist, setWatchlist] = useLocalStorage<WatchlistItem[]>(
    'niftypulse-watchlist',
    DEFAULT_WATCHLIST
  );
  const [activeSymbol, setActiveSymbol] = useState<string>('NIFTY 50');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFund, setSelectedFund] = useState<TradeIdea | null>(null);
  const [fundPins, setFundPins] = useLocalStorage<number[]>('niftypulse-fund-pins', []);
  const [customFunds, setCustomFunds] = useLocalStorage<TradeIdea[]>('niftypulse-custom-funds', []);
  const [compactMode, setCompactMode] = useLocalStorage('niftypulse-compact-mode', false);
  const [reducedMotion, setReducedMotion] = useLocalStorage('niftypulse-reduced-motion', false);
  const chartSectionRef = useRef<HTMLDivElement>(null);
  const watchlistSectionRef = useRef<HTMLDivElement>(null);

  const applyWorkspace = useCallback(
    (remote: WorkspaceResponse) => {
      setPins(remote.pins.length ? remote.pins : DEFAULT_PINS);
      setWatchlist(remote.watchlist.length ? remote.watchlist : DEFAULT_WATCHLIST);
      setFundPins(remote.fundPins);
      setCustomFunds(remote.customFunds);
      setCompactMode(remote.preferences.compactMode);
      setReducedMotion(remote.preferences.reducedMotion);
      setAutoRefresh(remote.preferences.autoRefresh);
      setTheme(remote.preferences.theme);
    },
    [setPins, setWatchlist, setFundPins, setCustomFunds, setCompactMode, setReducedMotion, setTheme]
  );

  const workspaceSnapshot = useMemo(
    () => ({
      pins,
      watchlist,
      fundPins,
      customFunds,
      preferences: {
        theme,
        compactMode,
        reducedMotion,
        autoRefresh,
      },
    }),
    [pins, watchlist, fundPins, customFunds, theme, compactMode, reducedMotion, autoRefresh]
  );

  useWorkspaceSync(Boolean(user), workspaceSnapshot, applyWorkspace);

  const openAnalyzer = useCallback((prefill: AnalyzerPrefill | null = null) => {
    setAnalyzerPrefill(prefill);
    setAnalyzerOpen(true);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const togglePin = useCallback(
    (symbol: string) => {
      const wasPinned = pins.includes(symbol);
      setPins((prev) =>
        wasPinned ? prev.filter((s) => s !== symbol) : [...prev, symbol]
      );
      // When pinning, also ensure the symbol is on the watchlist
      if (!wasPinned) {
        setWatchlist((prev) => {
          if (prev.some((i) => i.symbol === symbol)) return prev;
          const isIndex = indices.some((i) => i.symbol === symbol);
          return [...prev, { symbol, type: isIndex ? 'index' : 'stock' }];
        });
      }
    },
    [pins, setPins, setWatchlist, indices]
  );

  const handleReorder = useCallback(
    (items: WatchlistItem[]) => setWatchlist(items),
    [setWatchlist]
  );

  const handleRemove = useCallback(
    (symbol: string) => {
      setWatchlist((prev) => prev.filter((i) => i.symbol !== symbol));
      setPins((prev) => prev.filter((s) => s !== symbol));
    },
    [setWatchlist, setPins]
  );

  const handleAdd = useCallback(
    (symbol: string, type: 'index' | 'stock') => {
      setWatchlist((prev) => {
        if (prev.some((i) => i.symbol === symbol)) return prev;
        return [...prev, { symbol, type }];
      });
      if (type === 'index') {
        setPins((prev) => (prev.includes(symbol) ? prev : [...prev, symbol]));
      }
    },
    [setWatchlist, setPins]
  );

  const handleSelectStock = useCallback(
    (symbol: string) => {
      handleAdd(symbol, 'stock');
      window.requestAnimationFrame(() =>
        watchlistSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        })
      );
    },
    [handleAdd]
  );

  const handleOpenStockChart = useCallback((symbol: string) => {
    setActiveSymbol(symbol);
    window.requestAnimationFrame(() =>
      chartSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    );
  }, []);

  const handleSelectIndex = useCallback((symbol: string) => {
    setActiveSymbol(symbol);
    window.requestAnimationFrame(() =>
      chartSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    );
  }, []);

  const activeInstrument =
    indices.find((i) => i.symbol === activeSymbol) ??
    stocks.find((s) => s.symbol === activeSymbol) ??
    indices[0];

  const heroSymbols = useMemo(() => resolveHeroSymbols(pins), [pins]);
  const heroCards = heroSymbols
    .map((s) => indices.find((i) => i.symbol === s))
    .filter((i): i is IndexData => i !== undefined);

  const updatedLabel = updatedAt
    ? new Date(updatedAt).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <div className="app-shell">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="animate-float absolute -left-32 top-10 h-[28rem] w-[28rem] rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-500/10" />
        <div
          className="animate-float absolute -right-28 top-32 h-[26rem] w-[26rem] rounded-full bg-sky-400/20 blur-3xl dark:bg-sky-500/10"
          style={{ animationDelay: '2.5s' }}
        />
        <div
          className="animate-float absolute bottom-0 left-1/3 h-[24rem] w-[24rem] -translate-x-1/2 rounded-full bg-slate-300/25 blur-3xl dark:bg-rose-500/10"
          style={{ animationDelay: '4.5s' }}
        />
      </div>

      <div className="relative animate-fade-up">
        <Header
          theme={theme}
          onToggleTheme={toggleTheme}
          user={user}
          onOpenAuth={openAuth}
          onLogout={() => {
            void logout();
          }}
          onUpdateName={updateName}
          onChangePassword={changePassword}
          onOpenAnalyzer={() => openAnalyzer(null)}
          onOpenDesk={() =>
            document.getElementById('decision-desk')?.scrollIntoView({
              behavior: reducedMotion ? 'auto' : 'smooth',
              block: 'start',
            })
          }
          onOpenSearch={() => setSearchOpen(true)}
          onOpenFunds={() =>
            document.getElementById('your-funds')?.scrollIntoView({
              behavior: reducedMotion ? 'auto' : 'smooth',
              block: 'start',
            })
          }
          fundPins={fundPins}
          autoRefresh={autoRefresh}
          onToggleAutoRefresh={() => setAutoRefresh((enabled) => !enabled)}
          compactMode={compactMode}
          onToggleCompactMode={() => setCompactMode((enabled) => !enabled)}
          reducedMotion={reducedMotion}
          onToggleReducedMotion={() => setReducedMotion((enabled) => !enabled)}
        />
        <TickerTape indices={indices} lastTick={lastTick} />
        <FundPinnedRail
          pinnedCodes={fundPins}
          onSelectFund={setSelectedFund}
          funds={[...TRADE_IDEAS, ...customFunds.filter((fund) => !TRADE_IDEAS.some((item) => item.schemeCode === fund.schemeCode))]}
          onTogglePin={(code) =>
            setFundPins((current) =>
              current.includes(code) ? current.filter((item) => item !== code) : [...current, code]
            )
          }
        />

        <main className={`mx-auto max-w-[1600px] px-4 md:px-6 ${compactMode ? 'py-4' : 'py-6 md:py-8'}`}>
          {indices.length === 0 ? (
            <DashboardPlaceholder
              loading={loading}
              error={error}
              onRetry={refresh}
            />
          ) : (
            <>
          <motion.div
            layout
            className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          >
            {heroCards.map((idx) => (
              <MarketOverviewCard
                key={idx.symbol}
                index={idx}
                tick={lastTick[idx.symbol]}
                pinned={pins.includes(idx.symbol)}
                onTogglePin={togglePin}
                onClick={setActiveSymbol}
                isActive={idx.symbol === activeSymbol}
              />
            ))}
          </motion.div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div ref={chartSectionRef} className="lg:col-span-2">
              {activeInstrument ? (
                <IndexChart
                  index={activeInstrument}
                  tick={lastTick[activeInstrument.symbol]}
                  dataSource={source}
                />
              ) : (
                <div className="glass-card flex h-[340px] items-center justify-center rounded-2xl text-sm text-muted-foreground">
                  Loading chart…
                </div>
              )}
            </div>
            <div className="space-y-4">
              <MarketNewsPanel />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <TopMovers stocks={stocks} lastTick={lastTick} />
            </div>
            <div ref={watchlistSectionRef}>
              <Watchlist
                items={watchlist}
                onReorder={handleReorder}
                onRemove={handleRemove}
                onAdd={handleAdd}
                indices={indices}
                stocks={stocks}
                lastTick={lastTick}
                onSelectIndex={setActiveSymbol}
                onSelectStock={handleOpenStockChart}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
              />
            </div>
          </div>

          <div className="mt-6">
            <SectoralHeatmap sectors={sectors} />
          </div>

          <div id="your-funds" className="mt-6 scroll-mt-24">
            <TradeIdeas onSelectFund={setSelectedFund} pinnedCodes={fundPins} onTogglePin={(code) =>
              setFundPins((current) =>
                current.includes(code)
                  ? current.filter((item) => item !== code)
                  : [...current, code]
              )
            } />
          </div>

          <div className="mt-6">
            <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
              All Indices
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {indices.map((idx) => (
                <CompactIndexCard
                  key={idx.symbol}
                  index={idx}
                  tick={lastTick[idx.symbol]}
                  pinned={pins.includes(idx.symbol)}
                  onTogglePin={togglePin}
                  onClick={setActiveSymbol}
                  isActive={idx.symbol === activeSymbol}
                />
              ))}
            </div>
          </div>
            </>
          )}

          <div className="mt-6">
            <DecisionDesk
              activeSymbol={activeSymbol}
              indices={indices}
              stocks={stocks}
              onAnalyze={(prefill) => openAnalyzer(prefill)}
            />
          </div>

          <footer className="mt-10 border-t border-border/50 pt-6 pb-4 text-center">
            <p className="text-xs text-muted-foreground">
              NiftyPulse ·{' '}
              {source === 'live'
                ? 'Live data via Yahoo Finance'
                : loading
                  ? 'Connecting to live market data'
                  : 'Live market data unavailable'}{' '}
              · Not financial advice
              {updatedLabel ? ` · Last sync ${updatedLabel}` : ''}
            </p>
          </footer>
        </main>
        {selectedFund && (
          <FundDetails fund={selectedFund} onBack={() => setSelectedFund(null)} />
        )}
      </div>

      <AuthDialog />
      <AiAnalyzerDialog
        open={analyzerOpen}
        onClose={() => setAnalyzerOpen(false)}
        prefill={analyzerPrefill}
        indices={indices}
        stocks={stocks}
      />
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        indices={indices}
        stocks={stocks}
        onSelectIndex={handleSelectIndex}
        onSelectStock={handleSelectStock}
        funds={[...TRADE_IDEAS, ...customFunds.filter((fund) => !TRADE_IDEAS.some((item) => item.schemeCode === fund.schemeCode))]}
        onSelectFund={setSelectedFund}
        pinnedCodes={fundPins}
        onToggleFundPin={(fund) => {
          setCustomFunds((current) =>
            current.some((item) => item.schemeCode === fund.schemeCode)
              ? current
              : [...current, fund]
          );
          setFundPins((current) =>
            current.includes(fund.schemeCode)
              ? current.filter((code) => code !== fund.schemeCode)
              : [...current, fund.schemeCode]
          );
        }}
      />
    </div>
  );
}

function CompactIndexCard({
  index,
  tick,
  pinned,
  onTogglePin,
  onClick,
  isActive,
}: {
  index: IndexData;
  tick: 'up' | 'down' | 'same' | undefined;
  pinned: boolean;
  onTogglePin: (s: string) => void;
  onClick: (s: string) => void;
  isActive: boolean;
}) {
  const { formatPrice } = useFormatPrice();
  const isUp = index.change >= 0;

  return (
    <motion.div
      layout
      whileHover={{ y: -2 }}
      onClick={() => onClick(index.symbol)}
      className={`glass-card group cursor-pointer rounded-xl p-4 transition-all ${
        isActive ? 'ring-1 ring-emerald-500/30' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider">
          {index.symbol}
        </span>
        <button
          type="button"
          aria-label={pinned ? 'Unpin' : 'Pin'}
          onClick={(e) => {
            e.stopPropagation();
            onTogglePin(index.symbol);
          }}
          className={`rounded p-1 transition-opacity ${
            pinned ? 'opacity-100' : 'opacity-60 sm:opacity-0 sm:group-hover:opacity-100'
          }`}
        >
          <Pin
            className={`h-3.5 w-3.5 ${
              pinned ? 'text-emerald-400' : 'text-muted-foreground'
            }`}
            fill={pinned ? 'currentColor' : 'none'}
          />
        </button>
      </div>
      <motion.span
        key={index.price}
        initial={
          tick === 'up'
            ? { color: '#10B981' }
            : tick === 'down'
              ? { color: '#EF4444' }
              : {}
        }
        animate={{ color: 'hsl(var(--foreground))' }}
        transition={{ duration: 0.5 }}
        className="mt-2 block font-mono-tabular text-xl font-bold"
      >
        {formatPrice(index.price)}
      </motion.span>
      <div className="mt-1 flex items-center gap-2">
        <span
          className={`font-mono-tabular text-xs font-bold ${
            isUp ? 'text-emerald-500' : 'text-rose-500'
          }`}
        >
          {isUp ? '+' : ''}
          {index.change.toFixed(2)} ({isUp ? '+' : ''}
          {index.changePercent.toFixed(2)}%)
        </span>
      </div>
    </motion.div>
  );
}

export default App;
