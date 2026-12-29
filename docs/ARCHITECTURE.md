# Architecture

```
app/ components/ lib/    Expo app (iOS, Android, web)
shared/                  Pure TypeScript used by both sides: health maths, nutrients, meal ideas, types
server/                  Hono API on Node 24, Postgres, SQL migrations, food data, tests
```

The client reads through `lib/api.ts` (TanStack Query). Every write goes through one hook, `useSend`, which reports failures and refreshes cached reads. The production container serves the exported web app and the API from one origin.

## Decisions

**Keep Expo.** The app already ran on three platforms from one codebase. A rewrite would have bought nothing.

**Our own small API instead of a hosted backend.** Health data stays in one database you control, with no vendor account needed to run or test it. The cost is owning authentication, which is why it has the most tests.

**Postgres everywhere, embedded in development.** PGlite is Postgres compiled to WebAssembly, so development and tests run the same SQL as production with nothing to install. The suite also runs on real Postgres in CI.

**Plain SQL, no ORM.** Eight tables. The main analytics query is one statement that an ORM would hide.

**No build step on the server.** Node 24 runs TypeScript directly.

**Nutrients are copied into each diary entry.** Editing or deleting a food never changes past days. NULL means unknown and is carried through every total.

**Dates come from the client as local calendar days.** The server never guesses a timezone.

**Exercise does not raise the food target.** The target already includes activity level. Adding workouts on top would count them twice.

**Rules first, AI second.** Insights, ideas and plans are deterministic and testable. The AI only names foods and amounts; nutrition always comes from the database.

**No cache or job queue.** Queries are per-user and indexed. The only background job is a daily cleanup of expired sessions.

## Known ceilings

| Now | Change when |
| --- | --- |
| Rate limits live in process memory | You run more than one instance: move them to Postgres or Redis |
| Food search scans the table | It grows past about 50,000 foods: add a `pg_trgm` index |
| Every write refreshes all cached reads | Screens feel slow on poor networks: invalidate by key |

## Formulas

Maintenance uses Mifflin–St Jeor times an activity factor. Weight loss aims for about 0.5 kg a week, capped at 20% below maintenance. Protein is 1.6 to 1.8 g per kg, using at most a BMI-25 body weight. Workout energy uses MET values minus resting. Daily Values are the US FDA's for adults.
