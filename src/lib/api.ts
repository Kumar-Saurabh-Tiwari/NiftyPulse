const ACCESS_KEY = 'niftypulse-access';
const REFRESH_KEY = 'niftypulse-refresh';

export const API_URL = (
  import.meta.env.VITE_API_URL || 'https://niftypluse-backend.onrender.com'
).replace(/\/$/, '');

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY);
}

export function setSession(accessToken: string, refreshToken: string) {
  localStorage.setItem(ACCESS_KEY, accessToken);
  localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearSession() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export class ApiError extends Error {
  status: number;
  payload: {
    message?: string;
    workspace?: WorkspaceResponse;
    details?: unknown;
  };

  constructor(status: number, message: string, payload: ApiError['payload']) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  investingExperience: 'beginner' | 'intermediate' | 'advanced' | null;
  createdAt?: string;
}

export interface WorkspaceResponse {
  saved: boolean;
  updatedAt: string | null;
  pins: string[];
  watchlist: { symbol: string; type: 'index' | 'stock' }[];
  fundPins: number[];
  customFunds: {
    name: string;
    category: 'Equity' | 'Hybrid';
    style: string;
    schemeCode: number;
  }[];
  preferences: {
    theme: 'light' | 'dark';
    compactMode: boolean;
    reducedMotion: boolean;
    autoRefresh: boolean;
  };
}

export interface JournalEntry {
  id: string;
  symbol: string;
  name: string;
  side: 'buy' | 'sell';
  quantity: number;
  price: number;
  thesis: string;
  target: number | null;
  stop: number | null;
  status: 'open' | 'closed';
  closedPrice: number | null;
  outcomeNote: string;
  closedAt: string | null;
  createdAt: string;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: 'above' | 'below';
  targetPrice: number;
  note: string;
  notifyByEmail: boolean;
  notifyByPush: boolean;
  active: boolean;
  triggeredAt: string | null;
  triggerPrice: number | null;
  emailDeliveryStatus: 'pending' | 'sent' | 'failed' | 'skipped';
  pushDeliveryStatus: 'pending' | 'sent' | 'partial' | 'failed' | 'skipped';
  createdAt: string;
}

export interface EmailPreferences {
  priceAlerts: boolean;
  marketDigest: boolean;
  fundUpdates: boolean;
}

export interface AnalysisResult {
  stance: 'bullish' | 'bearish' | 'neutral' | 'cautious';
  headline: string;
  summary: string;
  ifBuying: string[];
  ifSelling: string[];
  risks: string[];
  whatWouldChangeTheView: string[];
  confidence: 'low' | 'medium' | 'high';
  confidenceReason: string;
  disclaimer: string;
}

export interface AnalysisRecord {
  id: string;
  symbol: string;
  side: 'buy' | 'sell' | 'review';
  thesis: string;
  provider: 'gemini' | 'rules';
  cached: boolean;
  result: AnalysisResult;
  createdAt: string;
}

type RequestOptions = RequestInit & { auth?: boolean };

let refreshPromise: Promise<boolean> | null = null;

async function refreshSession() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  const response = await fetch(`${API_URL}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.accessToken || !payload.refreshToken) {
    clearSession();
    return false;
  }
  setSession(payload.accessToken, payload.refreshToken);
  return true;
}

export async function api<T>(path: string, options: RequestOptions = {}, allowRefresh = true): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const useAuth = options.auth !== false;
  if (useAuth) {
    const token = getAccessToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(0, 'Cannot reach the NiftyPulse API. Start the backend on port 5000.', {});
  }

  if (response.status === 401 && allowRefresh && useAuth && !path.startsWith('/api/auth/')) {
    if (!refreshPromise) {
      refreshPromise = refreshSession().finally(() => {
        refreshPromise = null;
      });
    }
    const refreshed = await refreshPromise;
    if (refreshed) return api<T>(path, options, false);
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(response.status, payload.message || 'Request failed', payload);
  }
  if (payload.accessToken && payload.refreshToken) {
    setSession(payload.accessToken, payload.refreshToken);
  }
  return payload as T;
}
