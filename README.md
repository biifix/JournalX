# JournalX

JournalX is a futures trading journal that turns individual broker fills into trades you can review. Import a Tradovate CSV or log trades manually, then compare the numbers with your original plan, chart screenshots and notes.

[Explore the interactive demo](https://journal-x-8clp.vercel.app/demo) · [Open the full journal](https://journal-x-8clp.vercel.app/)

[![JournalX demo dashboard with an interactive equity curve, setup breakdown and trade review](docs/images/dashboard.jpg)](https://journal-x-8clp.vercel.app/demo)

**Try it in 30 seconds.** Select **MNQ** to narrow 24 trades to 12. Switch the chart from **USD** to **R-multiple** to see the result relative to the planned risk. Choose trade **#1** in **Trade review** to read the entry notes.

The read-only [demo](src/app/demo/page.tsx) uses 24 synthetic trades and the same chart components and statistics functions as the journal. It needs no sign-in and has no access to journal records. The full app requires authentication. The CSV example below uses a separate dataset.

Built with **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS 4** and **Supabase** (PostgreSQL, Auth and Storage).

## From nine fills to three trades

A broker records each execution separately. If you buy two contracts and sell them one at a time, JournalX groups those three fills into one trade. The [synthetic Tradovate export](samples/tradovate-fills.csv) shows how this works across three MNQ trades.

| Trade | Direction | Fills | Gross P&L | Fees | Net P&L |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | Long | 3 | $60.00 | $2.00 | $58.00 |
| 2 | Short | 2 | −$30.00 | $1.00 | −$31.00 |
| 3 | Long | 4 | $66.00 | $3.00 | $63.00 |
| **Total** | | **9** | **$96.00** | **$6.00** | **$90.00** |

Run the [import tests](src/lib/import/import.test.ts) to reproduce the individual results without a Supabase account.

```sh
npm ci
npm test -- src/lib/import/import.test.ts
```

## Review workflow

- **Before the session** — Record a daily directional bias, the reasoning behind it and supporting charts.
- **After a trade** — Add a rating, emotions, notes and screenshots. Tag setups and mistakes to find similar trades later.
- **At the end of the week** — Filter by date or tag, inspect the daily P&L calendar and compare net P&L, win rate, profit factor and average R. The calendar groups closed trades by closing date in Chicago time.

## Run locally

Use Node.js 22.19 or a compatible release, npm and a fresh Supabase project. Run commands from the repository root.

1. Install dependencies with `npm ci` if you skipped the example above.
2. In the Supabase SQL editor, run each file in [supabase/migrations](supabase/migrations/) once, in ascending filename order. The migrations create the tables, instrument definitions, database functions, access policies and private image bucket.
3. Copy the environment template with `cp .env.example .env.local` if you do not already have a local configuration. Set the following values from your Supabase project.

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   ```

   Both variables are visible to the browser. Never put a secret or service-role key in either field.

4. Enable email authentication in Supabase. For magic links, allow `http://localhost:3000/auth/callback` as a redirect URL. Adjust the origin if you use a different port.
5. Run `npm run dev` and open [the login page](http://localhost:3000/login). Use an email link or an existing email and password account.

### Check the import in the app

Open [Import trades](http://localhost:3000/trades/import) and choose the sample CSV. Use the **Fills** report for your own exports. The Orders report has a different layout.

On a fresh account, the preview should show three new trades. Confirm the import, then preview the same file again. All three trades should now be marked as duplicates. If the dashboard looks empty, select a range that includes **18–20 November 2026**.

## How the import works

1. [Parse and validate](src/lib/import/tradovate.ts) — Read the UTC timestamp and broker fill ID. Report malformed rows with line numbers.
2. [Reconstruct trades](src/lib/import/group-fills.ts) — Track the position separately for each account and contract. A trade starts when the position leaves zero and ends when it returns to zero. A reversal splits one fill between the closing trade and the new position.
3. [Build the preview](src/lib/import/plan.ts) — Match instruments, calculate fees and identify new, duplicate, partially imported and unknown-instrument trades.
4. [Save the import](supabase/migrations/20261122000000_import_fills.sql) — Insert trades and executions in one database transaction. A unique index on user, source and external ID protects against duplicate fills.

Executions are the source of truth for P&L. The database derives the result from quantity-weighted entry and exit prices, contract tick values and fees. Open trades have no realised result. See the [data model](docs/data-model.md) for formulas and worked examples.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm test` | Run the Vitest suite once |
| `npm run lint` | Check the code with ESLint |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |

The [application routes](src/app/) handle pages and server actions. [Shared components](src/components/) render forms and charts. [Domain logic and tests](src/lib/) cover imports, P&L, statistics, date ranges, tags and review inputs.

## Data privacy

Supabase row-level security scopes journal records to each user. Chart images live in the private `trade-images` bucket. Keep local credentials, personal broker exports and screenshots out of version control. Use the sample CSV for demonstrations.
