# CHESSORA

Responsive chess platform built with React, TypeScript, Vite, Node.js, and PostgreSQL.

## Run locally

Requirements: Node.js 22+ and PostgreSQL 15+. Docker Compose is optional for running PostgreSQL.

1. Copy `.env.example` to `.env` and replace `POSTGRES_PASSWORD` and the matching password in `DATABASE_URL` with a private local password.
2. With Docker Compose installed, start the database with `docker compose up -d db`. Otherwise, create a PostgreSQL database and user that match `DATABASE_URL`.
3. Run `npm install` and `npm run db:migrate`.
4. Configure the Google Apps Script mail relay as described below. Keep all secrets in `.env` locally or in the backend host's protected environment variables; never commit them or paste them into chat.
5. Start the API with `npm run api` and the web app with `npm run dev` in separate terminals. If Vite selects a different port because `4173` is busy, set `APP_ORIGIN` in `.env` to that exact browser origin.
6. Open `http://localhost:4173`. Both Vite development and preview servers proxy `/api` and `/ws` to the API on port `3001`. If Vite chooses another frontend port, set `APP_ORIGIN` to that exact origin before starting the API.
7. Run `npm test` for focused API-input validation tests and `npm run build` for type-checking and the production build.

`APP_ORIGIN` must exactly match the browser origin. Set it in `.env` if you access the app through a LAN address or a different port. Never commit `.env`.

## Architecture and milestones

- `src/App.tsx` contains navigation, dashboard, and game setup.
- The profile screen offers an optional local guest name without creating or authenticating an account. Guests can use that display name against the computer and join a separate, unrated online matchmaking queue; account ratings and private profile data remain protected.
- `src/ChessGame.tsx` implements legal chess moves/promotions, ten Stockfish strength settings, all nine time controls, local clocks, hints, undo/restart, results, and Stockfish move-by-move analysis with evaluation graph and replay.
- `src/TrainingPage.tsx` provides five rule-checked tactical puzzles, a daily rotation, local puzzle Elo/streaks, and interactive introductory lessons with saved progress.
- `src/OnlinePage.tsx` provides real-player matchmaking, private room links, live chess, reconnects, and draw/resign controls. Guest queues are separate; mixed account/guest rooms are unrated.
- `src/ProfilePage.tsx` and `src/authApi.ts` implement account creation/login, editable profiles, and same-origin API requests.
- `server/index.ts` is the Node/Express API; `server/online.ts` authenticates WebSocket sessions and processes online games; `server/onlineLogic.ts` validates moves with `chess.js`.
- `server/ratings.ts` calculates zero-sum Elo changes and records each online game's rating exactly once in the same PostgreSQL transaction as its result. `/api/ratings/me` returns the authenticated player's category ratings and history; `/api/ratings/leaderboard` returns real rated players only.
- `public/manifest.webmanifest`, `public/sw.js`, and `src/usePwa.ts` provide the installable app shell, platform-specific install guidance, static-asset offline support, and user-confirmed updates. The service worker never caches `/api` or `/ws` requests.
- `server/email.ts` sends verification and password-reset codes to a Google Apps Script HTTPS relay; `google-apps-script/Code.gs` sends the branded messages with MailApp. Six-digit codes are single-use, expire after 10 minutes, are HMAC-hashed with a server-only pepper, and allow at most five guesses.
- `server/migrations/001_accounts.sql` defines accounts and sessions; `002_online_games.sql` stores online games; `003_account_email.sql` creates email-code storage; `004_ratings.sql` adds per-category ratings, history, and the idempotent rating marker; `005_email_codes.sql` adds attempt and delivery limits; `006_guest_online_sessions.sql` adds isolated, unrated guest matchmaking. Legacy email links are no longer accepted; request a fresh code instead. `npm run db:migrate` applies migrations in order.
- Passwords are hashed with Argon2id. Sessions use cryptographically random opaque tokens; only SHA-256 token hashes are stored in PostgreSQL. The browser receives a `HttpOnly`, `SameSite=Strict` cookie, marked `Secure` in production.
- Auth routes require the configured Origin, cap JSON request size, and rate-limit login, registration, and email delivery. Email-code guesses and per-account delivery cooldowns are enforced in PostgreSQL. The in-memory per-IP limiter must be moved to shared storage before running multiple API instances.
- Stage 1 (implemented): responsive branded interface and navigation.
- Stage 2 (implemented): playable chess and real Stockfish 19 WASM engine.
- Stage 3 (implemented): PostgreSQL-backed accounts and profiles, email verification, password reset, and session revocation after a password change. The Apps Script relay and backend environment must be configured before email-dependent account actions can succeed.
- Stage 4 (implemented): authenticated WebSocket matchmaking by time control, private rooms, server-validated moves, PostgreSQL-backed positions, server-authoritative clocks, reconnection, presence, resignation, and draw offers. Account and guest matchmaking are kept separate; only account-vs-account games affect ratings.
- Stage 5 (implemented): separate Bullet, Blitz, Rapid, and Classical Elo pools; atomic/idempotent rating updates for all online game endings; per-player results and rating history; and a live leaderboard. Starting Elo is 1200. Only games completed after migration `004_ratings.sql` are rated; bot games do not affect online ratings.
- Stage 6 (implemented for computer games): Stockfish move-by-move evaluations, move judgements, alternative lines, an evaluation graph, and position replay. Saved online-game analysis is not yet available.
- Stage 7 (initial version implemented): daily tactical training, separate local puzzle rating and streaks, and interactive lessons. The current puzzle/lesson library is a small curated starter set; expanding the curriculum and server-backed progress remains future work.
- Stage 8: tournaments and broader social features.
- Stage 9 (PWA foundation implemented): install prompt and iOS/desktop instructions, manifest/icons, offline static app shell, and user-confirmed service-worker updates. HTTPS hosting and real-device installation checks remain pending; do not deploy without approval.

Computer-game clocks run locally in the browser; online clocks and result processing use PostgreSQL server time. PWA installation and Service Worker support require HTTPS in production (localhost is permitted for development). PostgreSQL must be running, all migrations applied, and the mail relay configured before account email actions can succeed. Production `APP_ORIGIN` must exactly match the HTTPS frontend origin. The current live-presence and WebSocket broadcast layer is a single API process; deploy multiple API instances only after adding shared pub/sub (for example Redis). No temporary public host has been configured from this workspace; do not deploy without explicit approval. The app does not show fake players, ratings, or achievements.

## Free public preview (prepared, not deployed)

`render.yaml` prepares one Render Free web service. It builds the frontend and serves it, the API, and WebSockets from the same origin; Render provides HTTPS for its `onrender.com` hostname. The backend reads Render's `PORT`, requires a public HTTPS `APP_ORIGIN`, and runs the SQL migrations before starting. Enter the exact service origin and all `sync: false` values in Render's protected environment settings.

Use Neon Free for PostgreSQL rather than Render's free database: Render Free Postgres expires after 30 days and is then eventually deleted. Neon currently describes its Free plan as permanent, with no card required, 100 compute-hours and 1 GB storage per project; its database scales to zero after inactivity. Free plans have limits and are suitable only for a small preview, not production. Render Free services sleep after 15 minutes without traffic and can take about a minute to wake; without a payment method, excess included usage can suspend the service rather than charge a card. See [Render Free services](https://render.com/docs/free) and [Neon pricing](https://neon.com/pricing) for current limits.

The requested `chessora.onrender.com` name is not reserved or checked by this configuration. Render assigns the public URL only when a service is actually created; if that name is unavailable, choose an unused service name such as `chessora-app` and set `APP_ORIGIN` to the URL Render assigns. Creating the service would publish the project, so that step remains unperformed pending your separate approval. Email verification also requires your own configured Apps Script relay and secrets; no cloud database, account, or email service has been created.

## Temporary CHESSORA email relay (closed testing only)

The relay uses your Google account to send real transactional email through Apps Script `MailApp`. Google publishes daily recipient quotas and may change them; a personal Gmail account currently has a limit of 100 recipients per day. This is a temporary closed-test setup, not a production mail service. Recipients will see the Google account's email address; CHESSORA is only the display name. Render Free cannot send outbound SMTP on ports 25, 465, or 587, so the backend calls the relay over HTTPS.

See Google's [Web Apps guide](https://developers.google.com/apps-script/guides/web), [`MailApp` reference](https://developers.google.com/apps-script/reference/mail/mail-app), and [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas) for current deployment behavior and limits.

### Prepare and deploy the Apps Script manually

1. Sign in to your own Google account and open [script.google.com](https://script.google.com/). Click **New project**.
2. Open `google-apps-script/Code.gs` in this project, copy its full contents, and replace the starter contents in the Apps Script editor. Rename the project `CHESSORA Mail Relay`.
3. In Apps Script, open **Project Settings** (gear icon) → **Script Properties** → **Add script property**. Add the property:
   - **Property:** `CHESSORA_MAIL_SECRET`
   - **Value:** generate a unique random secret as described below. Do not put the value in `Code.gs`, source control, or chat.
4. Click **Deploy** → **New deployment**. Select the gear beside **Select type**, choose **Web app**, and set:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   Then click **Deploy**. Google will ask you to authorize the script to send email; review the requested permission and approve it yourself. If your Google account or organization does not offer **Anyone**, stop here rather than making the endpoint public without its secret.
5. Copy the deployed **Web app URL**. It must end in `/exec`; use the deployment URL, not a `/dev` test URL.
6. For code changes later, use **Deploy** → **Manage deployments** → edit the deployment and select a new version. The `/exec` URL normally remains the same.

### Configure the backend environment

Generate two independent values using PowerShell or a terminal with Node.js:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Run the command twice. Do not reuse values. Add these variables to the backend's protected environment settings (for local development, put them in the ignored `.env` file):

| Variable | Value |
| --- | --- |
| `APPS_SCRIPT_URL` | The deployed Apps Script `/exec` URL |
| `APPS_SCRIPT_SHARED_SECRET` | The first random value; use the exact same value for `CHESSORA_MAIL_SECRET` in Script Properties |
| `EMAIL_CODE_PEPPER` | The second independent random value; used only by the backend to hash six-digit codes |
| `APP_ORIGIN` | Exact browser origin; for a future Render service, its `https://<service>.onrender.com` address |
| `DATABASE_URL` | The PostgreSQL connection string, stored only in backend environment settings |

`APPS_SCRIPT_SHARED_SECRET` and `EMAIL_CODE_PEPPER` are server-only. Never prefix them with `VITE_`, put them in client-side settings, expose them in browser code, or send them through chat. After setting cloud environment values, restart/redeploy the backend so it reads them. No cloud environment values or public deployment have been created from this workspace.

### Verify actual delivery

After you deploy the script and configure the backend, run `npm run db:migrate`, start the backend, then use the registration form with an email address you control. Confirm the branded CHESSORA message arrives, enter its six-digit code, and verify login works only after confirmation. For password recovery, request a reset for that verified account, confirm the second email arrives, use its code to set a new password, and verify the old session is revoked. Do not use a production or third-party address without the owner's consent.

This workspace cannot run a real delivery check until you deploy the script, configure your own Google authorization and backend secrets, and provide access to the resulting test environment. No Google account was accessed and no real email was sent during preparation.

Stockfish is distributed under GPL-3.0; its licence is included in `public/stockfish/Copying.txt`.
