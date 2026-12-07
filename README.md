# NiftyPulse Frontend

The React/Vite frontend is part of the full-stack NiftyPulse application. See
the [project README](../README.md) for backend setup, MongoDB and Brevo
configuration, verification and OTP sign-in, email alert options, system design
limitations, and Render deployment notes.

## Run locally

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Start the backend separately for account, workspace, journal, price alert, and
AI features. The frontend defaults to the API at `http://localhost:5000`; set
`VITE_API_URL` in `.env` to override it.

## Checks

```powershell
npm run build
npm run lint
npm test
```
