# Deploying

Production runs on [Cloudflare Workers](https://developers.cloudflare.com/workers/), in the `@bywilliaml` account, as the Worker `bywilliaml-com`. The [OpenNext adapter](https://opennext.js.org/cloudflare) turns the Next.js build into a Worker. If you've forked this repo, change `account_id`, the database id and the names in `wrangler.jsonc`.

## The Cloudflare setup

- **`wrangler.jsonc`** describes the Worker: its assets, the `DB` database, the `IMAGES` binding that resizes pictures for `next/image`, and the plain settings (`APP_URL`, `ADMIN_EMAILS`).
- **`worker.js`** is the entry point. It wraps OpenNext's Worker to send `http://` visitors to `https://`, and to give resized pictures a week of browser caching, which OpenNext leaves out.
- **`open-next.config.ts`** serves prerendered pages from the deploy itself, read-only. If a page ever needs `revalidate`, add an R2 cache there first.
- **`public/_headers`** sets caching for files in `public/`. Cloudflare serves those before Next runs, so `headers()` in `next.config.ts` has no effect on them.
- **Database**: Cloudflare D1 (SQLite), named `bywilliaml-com`. `/meet`, `/admin` and `/date` use it.
- **Domain**: a route, `bywilliaml.com/*`, added in the dashboard under the Worker's **Domains** tab. It catches visitors before the DNS record's target is contacted, but it needs that record to exist and be proxied (orange cloud). The record still names the old Railway host, which receives no traffic. Don't delete the record without adding `bywilliaml.com` as a custom domain straight after.

## Secrets

Set these on the Worker, under **Settings → Variables and Secrets**, or with `npx wrangler secret put NAME`. They survive deploys. The rest of the site runs without them.

| Secret | For |
| --- | --- |
| `RESEND_API_KEY` | Emailing `/date` answers. A send-only key for the verified `bywilliaml.com` domain. |
| `SCHEDULING_ENCRYPTION_KEY`, `SCHEDULING_SESSION_SECRET` | `/meet` and `/admin`. See `SCHEDULING.md`. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET` | Calendar accounts. See `SCHEDULING.md`. |

`DATE_NOTIFY_EMAIL` and `DATE_EMAIL_FROM` are optional; the defaults are in `src/lib/date/requests.ts`.

## Deploying a change

With the repo connected under the Worker's **Settings → Builds**, every push to `main` builds and deploys. The settings there are:

- Build command: `npm run build:cloudflare`
- Deploy command: `npm run deploy`
- Preview command: `npx wrangler preview`

Pushes to any other branch build a preview with its own `workers.dev` address and leave the live site alone. Previews have no database or secrets, so `/meet`, `/admin` and sending a `/date` answer only work locally and on the live site.

By hand, after `npx wrangler login`: `npm run build:cloudflare && npm run deploy`. To undo a bad deploy, `npx wrangler rollback`.

## Database changes

Add a numbered `.sql` file to `db/migrations/`, then run `npm run migrate` **before** deploying the code that needs it. Deploys don't run migrations, because the token Cloudflare's builds use can't edit D1.

## Running it locally

`npm run dev` works as usual, with a local copy of the database. Run `npm run migrate:local` once to create its tables. `npm run preview` runs the real Worker build, so use that to check anything Cloudflare-specific. Local secrets go in `.dev.vars` (see `.env.example`).

## Gotchas

- **Always build with `npm run build:cloudflare`.** Its second step, `populateCache`, copies the prerendered pages into the deploy. Without it pages still load, but slower, and the share images fail. A healthy page answers with `x-nextjs-cache: HIT` or `x-opennext-cache: HIT`.
- **Keep the Worker small.** This one is about 2.7 MB compressed. The limit is 10 MB on the paid plan the account uses, and 3 MB on the free one. `npx wrangler deploy --dry-run` prints the size.
- **The build-time clock is real**: anything rendered from `new Date()` at build time shows whenever the last build ran, not the current time.
- **There is no writable disk or long-lived process.** Read files at build time, and keep state in D1. The `/date` rate limit is in memory, so it is approximate.
- **OAuth redirect URIs are built from `APP_URL`** and must match the Google Cloud and Zoho console entries exactly. A trailing slash or a `www.` mismatch fails the callback with an opaque error.
- **Google refresh tokens last 7 days** while the OAuth consent screen sits in *Testing*. Publishing the app makes them long-lived.
