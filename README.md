# NiftyPulse Frontend

NiftyPulse is a full-stack Indian market research dashboard intended to help
people make more deliberate investing decisions. This package is the React,
TypeScript, and Vite browser application. It does not place trades and is not
financial advice.

The root [README](../README.md) provides the complete product overview and
local setup for both packages. This file explains frontend features,
configuration, development, production considerations, and limitations.

## Features

- Market dashboard with index/stock quotes and charts, breadth, sectors,
  movers, headlines, and mutual-fund NAV history
- Search, watchlists, pinned indices and funds, dashboard preferences, and
  theme selection
- Registration with email verification, password login, and passwordless
  one-time-code sign-in
- Account settings for profile, password, and email notification interests
- Editable display name and optional investing-experience profile used to
  tailor AI explanations
- MongoDB-backed workspace preferences, trade journal, and price alerts
- AI-assisted explanation of buy/sell ideas with analysis history; output is
  informational and not a trade recommendation
- Responsive dashboard UI with charts, accessible dialogs/menus, and
  branded authentication flows

## Requirements

- Node.js 18 or newer and npm
- The NiftyPulse backend running for authentication, saved workspace data,
  journal, alerts, email preferences, and AI analysis
- MongoDB and optional Gemini/Brevo configuration are managed by the backend;
  do not place those secrets in frontend variables

## Run locally

From this directory in PowerShell:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

The Vite development server opens at `http://localhost:5173`. By default, it
uses the deployed API at `https://niftypluse-backend.onrender.com`. To use a
locally running backend, set `VITE_API_URL=http://localhost:5000` in `.env`
(see [backend setup](../NiftyPluse-Backend/README.md)).

## Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Express API base URL; use `https://niftypluse-backend.onrender.com` for the deployed API or `http://localhost:5000` for a local backend |
| `VITE_YAHOO_API_BASE` | Optional Yahoo Finance proxy base; defaults to the Vite development proxy `/api/yahoo` |
| `GNEWS_API_KEY` | Optional news key read by the development server; keep it server-only and do not rename it to `VITE_GNEWS_API_KEY` |

Variables prefixed with `VITE_` are embedded in client-side assets and are
visible to users. Never store Gemini, Brevo, MongoDB, JWT, or other private
credentials in frontend environment variables. Configure those only in the
backend's `.env` or hosting-provider secret settings.

## App and API behavior

The frontend uses the Express API for authentication and user-specific data:

- Account flows: register, verify email, sign in with password or OTP, refresh
  and logout, and update account settings
- Workspace: persist watchlists, pinned funds/indices, and dashboard
  preferences across sessions
- Journal and alerts: create and manage trade notes and price thresholds
- Email interests: configure price-trigger emails, weekday market/watchlist
  digests, and pinned-fund NAV updates
- Browser push: enable or disable price-alert popups for this account and
  choose push delivery per saved alert
- AI: request an analysis and view saved analysis history

Price-trigger checks rely on fresh quote updates while the dashboard is open;
the backend also checks active alerts every five minutes during NSE market
hours and can send Web Push through the registered service worker while this
tab is closed. Push requires a signed-in account, browser permission, HTTPS
(localhost is allowed for development), and backend VAPID configuration.
Browser/OS background policies, device connectivity, and Yahoo Finance delays
can affect delivery. Users can disable push globally in **Settings → Alerts**
or turn it off on an individual alert. Market and fund emails are sent by the
backend's weekday digest job. Email requires valid Brevo settings, a verified
sender, and authorization of the backend's public outbound IP when Brevo IP
restrictions are enabled. A private address such as `192.168.x.x` cannot
authorize a server with Brevo.

The optional investing-experience profile (new, some experience, or
experienced) is editable in account settings and only changes the level of
explanation in AI analysis; it is not used to assess suitability or provide
financial advice.

Market quotes, news, and fund data may be fetched from third-party providers
by the frontend. Provider delays, stale values, throttling, or outages can
affect these sections. The application does not execute trades.

## Build, lint, and tests

```powershell
npm run build
npm run typecheck
npm run lint
npm test
```

`npm run build` performs the TypeScript project build and creates production
assets in `dist`. The frontend test command currently discovers zero tests;
backend behavior tests live in
[NiftyPluse-Backend](../NiftyPluse-Backend/README.md).

## Production and hosting

Build the static frontend with `npm run build` and deploy the `dist` output to
a static host. Set `VITE_API_URL` to the deployed Express API and configure
that API's `CLIENT_ORIGIN` to include the deployed frontend origin.

Vite's `/api/yahoo` proxy and development middleware are not production
services. Configure production server-side routes or a reverse proxy for
Yahoo Finance, news, and fund data as needed; do not expose private provider
keys in browser code. The backend's [Render configuration](../NiftyPluse-Backend/render.yaml)
deploys the API and a separate weekday email-digest cron, not the frontend.
The same Render configuration also includes a five-minute price-alert cron.
Deploy the frontend over HTTPS so browsers can register the service worker and
receive Web Push. Set matching VAPID public/private keys and a contact subject
in the backend API and price-alert cron environment; the private key must
never be exposed to this frontend.

## Product and system limitations

- This is a market research and journal tool, not a broker or trading system.
- AI output can be inaccurate or incomplete; validate information
  independently and do not treat it as financial advice.
- Public quote, headline, and fund data sources have no application-controlled
  availability guarantee and may return stale or incomplete data.
- Price alerts are triggered only when fresh quotes are received by an open
  dashboard. The scheduled digest is a separate email feature.
- Email delivery depends on backend configuration, Brevo account limits,
  sender verification, authorized outbound IPs, delivery latency, and spam
  filtering.
- Payment processing, paid subscriptions, and premium entitlements are not
  implemented.

See the root [README](../README.md) and
[backend README](../NiftyPluse-Backend/README.md) for complete system design,
backend environment configuration, API routes, and deployment details.
