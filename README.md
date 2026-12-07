# NiftyPulse Frontend

The React/Vite frontend is part of the NiftyPulse full-stack application. See
the [project README](../README.md) for the complete local setup, backend and
MongoDB configuration, feature overview, tests, and deployment limitations.

To run this package on its own:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Start the backend separately for account, workspace, journal, alert, and AI
features. The frontend defaults to `http://localhost:5000` for its API. Set
`VITE_API_URL` in `.env` to override it.
