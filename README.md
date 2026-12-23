# LinkBridge

LinkBridge is a guest post and backlink collaboration platform. Website owners list verified sites, send placement requests, and confirm that published links stay live.

## Stack

- Next.js App Router, TypeScript, Tailwind CSS
- Supabase Auth, Postgres, Storage, and Realtime (`@supabase/ssr`)
- Zod, React Hook Form, lucide-react, Recharts
## Current status

Members can register, list websites with a marketplace image, send a two-way link exchange request, chat, and complete the exchange after both published links are checked. The app is free, with an admin panel for review and moderation.

## Getting started

1. Create a Supabase project.
2. Copy `.env.example` to `.env` or `.env.local` and fill in the keys.
3. In the Supabase SQL editor, run these migrations in order:
   - `supabase/migrations/20261223120000_init_linkbridge.sql`
   - `supabase/migrations/20261223133000_website_status_guard.sql`
   - `supabase/migrations/20261223140000_marketplace_review_access.sql`
   - `supabase/migrations/20261223150000_exchange_request_guard.sql`
   - `supabase/migrations/20261223160000_link_checks.sql`
   - `supabase/migrations/20261223170000_admin_moderation.sql`
   - `supabase/migrations/20261223180000_listing_options.sql`
   - `supabase/migrations/20261223190000_chat_module.sql`
   - `supabase/migrations/20261223200000_user_preferences.sql`
   - `supabase/migrations/20261223210000_smart_matching.sql`
   - `supabase/migrations/20261223220000_trust_quality.sql`
   - `supabase/migrations/20261223230000_content_workflow.sql`
   - `supabase/migrations/20261223240000_ai_usage.sql`
   - `supabase/migrations/20261223250000_billing_analytics.sql`
   - `supabase/migrations/20261223260000_teams_security.sql`
   - `supabase/migrations/20261223270000_admin_panel.sql`
   - `supabase/migrations/20261223280000_exchange_images_email.sql`
   - `supabase/migrations/20261223281000_exchange_link_policies.sql`
   - `supabase/migrations/20261223282000_push_notifications.sql`
4. In Supabase Auth, enable Email. Set the Site URL to the app origin, then add these redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/reset-password`
   - `http://localhost:3001/auth/callback`
   - `http://localhost:3001/reset-password`
5. Install and start the app:

```bash
npm install
npm run dev
```

Open the local URL printed by `npm run dev`. If port 3000 is busy, that is usually [http://localhost:3001](http://localhost:3001).

The static admin account is created automatically when the app starts, and again when `/login` is opened. You can also create it with:

```bash
npm run seed:admin
```

Sign in at `/login` with:

- Email: `admin@linkbridge.local`
- Password: `AdminPanel1`

Then open `/admin`. This account stays admin and active.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run test` | Run unit tests |
| `npm run test:e2e` | Run Playwright tests |

## Environment variables

| Variable | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser | Publishable key |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser | Optional fallback for older projects |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Privileged server operations |
| `NEXT_PUBLIC_APP_URL` | Browser | Auth redirects, sitemap, and robots |
| `CRON_SECRET` | Server only | Authorizes scheduled link checks |
| `OPENAI_API_KEY` | Server only | Optional assistant drafts if that module is enabled later |
| `RESEND_API_KEY` | Server only | Request, chat, and link emails |
| `EMAIL_FROM` | Server only | From address for those emails |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Browser | Browser push public key |
| `VAPID_PRIVATE_KEY` | Server only | Browser push private key |
| `VAPID_SUBJECT` | Server only | Contact URI for browser push |

Never expose `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `OPENAI_API_KEY`, `RESEND_API_KEY`, or `EMAIL_FROM` to the browser.

## SEO

Public pages include titles, descriptions, Open Graph tags, a sitemap, and `robots.txt`. Member, auth, and admin routes are marked `noindex`. The homepage also publishes FAQ structured data.

## Security

- Roles are enforced in server actions and Row Level Security.
- The service role key stays on the server.
- Website verification and link checks fetch only public `http`/`https` pages. Private IPs, local hosts, and unsafe redirects are blocked.
- Auth callbacks accept only same-origin paths.
- Responses send CSP, frame, content-type, referrer, and permissions headers.
- Login, registration, requests, reports, and link checks use a shared Postgres rate limiter when the service role is configured, with an in-memory fallback.
- Arranged placements use `rel="sponsored"` or `rel="nofollow"`.
- Spam and link-farm signals go to admin review. Flags do not ban anyone automatically.

## Scheduled jobs

Published, verified, and completed placements are rechecked by:

```http
GET /api/cron/link-checks
Authorization: Bearer <CRON_SECRET>
```

The job records the latest rel value, notifies both parties if a live link disappears, and sends in-app deadline reminders. On Vercel, `vercel.json` runs this every 6 hours. Set `CRON_SECRET` in the host environment so the platform can call the route.

Request, decision, chat, and link emails are sent when `RESEND_API_KEY` and `EMAIL_FROM` are set. Members can turn email off in Settings. In-app notifications are always stored. Browser push is sent when VAPID keys are set and the member turns notifications on.

## Hostinger

To publish this app on `zintool.com`, follow `HOSTINGER.md`.

## Testing

```bash
npm run lint
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

Manual checks:

1. Open `/`, `/about`, `/robots.txt`, and `/sitemap.xml`.
2. Confirm signed-out visits to `/dashboard` and `/admin` redirect to login.
3. Register, verify a website, approve it as admin, send a two-way exchange request, publish both links, and recheck them.
4. Toggle theme, collapse the sidebar, open Ctrl+K, switch marketplace grid/list, and save a favorite.
5. Call `/api/cron/link-checks` without the bearer token and confirm it returns 401.

Playwright member and admin flows run when `E2E_EMAIL`, `E2E_PASSWORD`, `E2E_ADMIN_EMAIL`, and `E2E_ADMIN_PASSWORD` are set.

## Deployment

1. Push the repository to the host.
2. Set every variable from `.env.example` in the host dashboard. Use the production app URL for `NEXT_PUBLIC_APP_URL`.
3. Add the production callback URLs in Supabase Auth:
   - `https://your-domain.com/auth/callback`
   - `https://your-domain.com/reset-password`
4. Run the SQL migrations on the production Supabase project.
5. Build with `npm run build` and start with `npm run start`, deploy to Vercel, or follow `HOSTINGER.md` for zintool.com.
6. Confirm `/robots.txt`, `/sitemap.xml`, and a 401 from the cron route without `CRON_SECRET`.
7. Promote the first admin with the SQL above.

## Design tokens

| Token | Value |
|---|---|
| Primary | `#4F46E5` |
| Accent | `#0D9488` |
| Background | `#F8FAFC` |
| Text | `#0F172A` |
| Success | `#16A34A` |
| Warning | `#D97706` |
| Error | `#DC2626` |

Tokens live in `src/app/globals.css`, including the dark theme.
