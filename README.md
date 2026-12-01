# TripSplit

Group travel budgets and expense splitting, on a 3D globe. iOS, Android and web from one Expo codebase.

- **Trips on a real Earth.** Every destination glows on a NASA Blue Marble globe; routes join your trips in date order and the globe flies to the trip you open.
- **Budget in blocks.** Split the plan into lodging, transport, food… and see how much of each block is spent.
- **Expenses in any currency.** Pay in yen on a trip in euros: the expense is converted at that day's ECB rate and the rate is stored, so balances never drift.
- **Fair splits.** Equal, by percentage or by amount, without ever losing a cent. "Who owes whom" uses the **minimum number of transfers**.
- **Scan a receipt.** Take a photo, AI reads each line, tap the avatars of who had what, done.
- **Live and shared.** Invite friends with a code; every change appears on everyone's phone in real time.
- **Yours.** Four languages (es, en, ca, fr), light or dark theme, five accent colors, amounts also shown in your own currency.

## Stack

| Area  | Choice                                                                                   |
| ----- | ---------------------------------------------------------------------------------------- |
| App   | Expo SDK 58 (runs in Expo Go), React Native 0.88, strict TypeScript, Expo Router         |
| Data  | Supabase: Auth, Postgres with row-level security, Realtime, Edge Functions               |
| State | TanStack Query for server data, Zustand for local preferences, Zod at every boundary     |
| UI    | Own design system ("Vuelo nocturno"), Reanimated, Gesture Handler, Haptics, Lucide icons |
| Globe | globe.gl (three.js) in a WebView on native and a sandboxed iframe on web                 |
| AI    | Claude via a Supabase Edge Function (the key never reaches the app)                      |
| i18n  | i18next with typed keys; a test keeps the four locales in sync                           |
| Tests | Jest for the money and split logic; SQL test suites for the RLS policies                 |

## Things worth a look

- **Money is never a float.** Amounts are integers in each currency's minor units (`src/lib/money.ts`). Splits use the largest-remainder method, so 10 € between 3 is 3,34 + 3,33 + 3,33.
- **Minimum transfers** (`src/features/expenses/settle-up.ts`): the usual greedy settle-up is not always optimal. The exact minimum is _people − (max number of zero-sum subgroups)_, found with bitmask dynamic programming; a test shows a case where greedy needs 4 transfers and this finds 3.
- **The database enforces the rules, not just the app.** Every table has RLS; column-level grants stop the client from writing owners, invite codes or timestamps; a deferred constraint trigger guarantees the shares of an expense always add up to its total (`supabase/migrations/`).
- **RLS is tested.** `supabase/tests/*.sql` impersonate several users inside a rolled-back transaction and assert what each one can see and change (`npm run db:test`).
- **AI with guard rails** (`supabase/functions/scan-receipt`): signed-in users only, trip membership checked through RLS, 30 scans per user per day, photos never stored, structured outputs plus Zod validation of the reply.

## Run it

```bash
npm install
cp .env.example .env    # optional: without keys the app runs in demo mode with sample data
npx expo start          # scan the QR with Expo Go, or press w for the web
```

With your own Supabase project:

```bash
npx supabase login
npx supabase link --project-ref <your-ref>
npx supabase db push --remote
cp supabase/functions/.env.example supabase/functions/.env   # add ANTHROPIC_API_KEY
npx supabase secrets set --env-file supabase/functions/.env
npx supabase functions deploy scan-receipt --use-api
```

`.env` only holds the project URL and the **publishable** key. Secret keys never go in the app.

## Scripts

| Command            | What it does                                        |
| ------------------ | --------------------------------------------------- |
| `npm run check`    | Typecheck, lint, format check and unit tests        |
| `npm run db:test`  | RLS and integrity tests against the linked database |
| `npm run db:types` | Regenerate TypeScript types from the live schema    |

## Docs

Product, architecture, design system, decisions (with the reasons and the alternatives) and the security review of every phase live in [`docs/`](docs/).
