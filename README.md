# HealthStack

Food, movement and weight in one place, on iOS, Android and the web. Every insight tells you which of your own days it came from.

- **Food**: search 689 foods (Indian staples plus USDA data), describe a meal in plain words, create your own, copy yesterday. Calories, macros and 13 micronutrients, with a clear note when a food's data is incomplete.
- **Move**: steps, workouts with sets and reps, weekly active minutes, estimated energy.
- **Trends**: day, week, month and 3-month views, each compared with the period before. Every chart has a table view.
- **Coach**: meal ideas and day plans that fit your targets, diet and foods to avoid. Optional AI chat.
- **Your data**: export or delete everything from your profile.

HealthStack gives general wellness information, not medical advice.

## Run it

Needs Node 24. Nothing else: without `DATABASE_URL`, the API uses an embedded Postgres in `server/.data`.

```bash
npm install && npm --prefix server install
npm run api        # API on http://localhost:3000
npm run web        # app on http://localhost:8081 (second terminal)
```

For a phone on the same network, start the app with `EXPO_PUBLIC_API_URL=http://<your-computer-ip>:3000 npm start`.

## Check it

```bash
npm run typecheck && npm run lint
npm test           # server and shared logic, on embedded Postgres
```

Set `TEST_DATABASE_URL` to run the same tests on a real Postgres. Use an empty database: tests create users in it.

## Deploy

One container serves the API and the web app.

```bash
docker build -t healthstack .
docker run -p 3000:3000 -e DATABASE_URL=postgres://... healthstack
```

Or try the whole stack locally with `POSTGRES_PASSWORD=... docker compose up --build`. Migrations and food data load on start. `GET /healthz` checks the app and its database.

Before going live:

1. Use a managed Postgres with daily backups.
2. Put it behind HTTPS (sign-in cookies are `Secure`) and set `TRUST_PROXY=1` so rate limits see real client addresses.
3. Give it at least 512 MB of memory. Password hashing uses 64 MB per sign-in.
4. Set `RESEND_API_KEY` and `MAIL_FROM` for password resets, and `AI_API_KEY` for chat. Both are optional and hidden in the app when unset.
5. Publish a privacy policy. App stores require one for health data.

For phones, set `EXPO_PUBLIC_API_URL` to the public URL and build with `npx eas-cli build`. All settings are in [.env.example](.env.example).

## More

- [Product: audience, research, roadmap](docs/PRODUCT.md)
- [Architecture and decisions](docs/ARCHITECTURE.md)
- [Security and privacy](docs/SECURITY.md)
