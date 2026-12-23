# Deploy LinkBridge to zintool.com on Hostinger

This app is a Next.js server app. Host it as a Hostinger **Web app / Node.js** site, not as static files in `public_html`.

Live URL: [https://zintool.com](https://zintool.com)

## 1. Prepare the code

1. Confirm the production build works locally:

```bash
npm install
npm run build
```

2. Generate browser push keys and keep them for Hostinger:

```bash
npm run vapid
```

3. Put the project on GitHub, or zip the project **without** `node_modules`, `.next`, and `.env`.

Do not upload `.env`. Hostinger stores production secrets separately.

## 2. Clear old table data

In the Supabase SQL editor, run every migration in `supabase/migrations/` in filename order, including:

- `20261223280000_exchange_images_email.sql`
- `20261223281000_exchange_link_policies.sql`
- `20261223282000_push_notifications.sql`

Then run `supabase/wipe-data.sql`. That deletes users, websites, requests, chats, and notifications. Categories, site settings, and email templates stay.

Supabase does not allow deleting storage files with SQL. After the wipe, open **Storage → website-images**, select all files, and delete them.

This wipe cannot be undone.

## 3. Create the Hostinger web app

1. Log in to Hostinger hPanel.
2. Open **Websites**.
3. Click **Add website**.
4. Choose **Web app** / **Node.js Apps**.
5. Connect **zintool.com**. If the domain is not ready, use a temporary domain first, then connect zintool.com later.
6. Import the GitHub repository, or upload the project files.

## 4. Build settings

Use these values:

| Setting | Value |
|---|---|
| Framework | Next.js |
| Node.js version | 20 or 22 |
| Package manager | npm |
| Build script | `build` |
| Output directory | `.next` |
| Start command | `npm run start` |

Hostinger applies Next.js standalone output. Keep `next.config.ts` as a config object.

If the build fails with `connect ECONNREFUSED` while compiling `globals.css`, keep `experimental.turbopackPluginRuntimeStrategy` set to `"workerThreads"` in `next.config.ts`, then redeploy.

## 5. Environment variables

Add these in Hostinger before the first deploy. `NEXT_PUBLIC_*` values are needed at build time.

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_APP_URL=https://zintool.com
CRON_SECRET=replace-with-a-long-random-secret
RESEND_API_KEY=your-resend-api-key
EMAIL_FROM=LinkBridge <noreply@zintool.com>
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your-vapid-public-key
VAPID_PRIVATE_KEY=your-vapid-private-key
VAPID_SUBJECT=mailto:noreply@zintool.com
```

If the live site uses `www.zintool.com`, set `NEXT_PUBLIC_APP_URL` to that exact URL.

Do not wrap Hostinger values in quotes. Use `https://zintool.com`, not `"https://zintool.com"`.

Never put `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `RESEND_API_KEY`, or `VAPID_PRIVATE_KEY` in browser code.

## 6. Supabase Auth URLs

In Supabase: **Authentication → URL configuration**

- Site URL: `https://zintool.com`
- Redirect URLs:
  - `https://zintool.com/auth/callback`
  - `https://zintool.com/reset-password`
  - `https://www.zintool.com/auth/callback`
  - `https://www.zintool.com/reset-password`

Keep email confirmation enabled.

## 7. Email for signup and alerts

1. Create a Resend account.
2. Verify `zintool.com` as a sending domain.
3. Set `RESEND_API_KEY` and `EMAIL_FROM` in Hostinger.
4. Signup verification mail still comes from Supabase Auth. In Supabase Auth, set the Site URL to `https://zintool.com`. For reliable delivery, add custom SMTP in Supabase if you want those messages to come from your domain.

Without Resend, in-app notifications still work. Request, accept, reject, and chat emails will not send.

## 8. Deploy

1. Click **Deploy**.
2. Wait for the build to finish.
3. Open [https://zintool.com](https://zintool.com).
4. Confirm SSL is active. Hostinger installs it after DNS connects.

If you change environment variables later, save them and redeploy.

If the site shows **Internal Server Error**, open the website dashboard **Runtime logs**. The Node app is not answering yet. Confirm the start command is `npm run start`, then redeploy.

## 9. Sign in as the static admin

The live app creates this admin automatically after deploy, as long as `SUPABASE_SERVICE_ROLE_KEY` is set.

1. Open [https://zintool.com/login](https://zintool.com/login).
2. Sign in with:
   - Email: `admin@linkbridge.local`
   - Password: `AdminPanel1`
3. Open [https://zintool.com/admin](https://zintool.com/admin).

If you wipe table data, open `/login` again. The static admin is recreated.

## 10. Scheduled link checks

Hostinger does not use `vercel.json`. Add a cron job:

1. Open the zintool.com website dashboard.
2. Go to **Advanced → Cron Jobs**.
3. Choose **Custom**.
4. Use a command like:

```bash
curl -fsS -H "Authorization: Bearer YOUR_CRON_SECRET" https://zintool.com/api/cron/link-checks
```

5. Run it every 6 hours.

A request without the bearer token must return 401.

## 11. Live checks

Test these on zintool.com with two real accounts:

1. Sign up, confirm email, sign in, sign out.
2. Add a website, upload a marketplace image, verify it, approve it in `/admin`.
3. Send a request. The other user should get an in-app notification, email, and browser push after they turn push on.
4. Accept or reject the request. The first user should get a notification.
5. Send a chat message. The other user should get a notification, email, and push.
6. After accept, both users publish their pages. The checker should mark each live link verified.
7. Complete the exchange after both links are live.
8. Open `/robots.txt` and `/sitemap.xml` and confirm they use `https://zintool.com`.

Browser push needs HTTPS, the VAPID keys, the push migration, and the user clicking **Turn on** on `/notifications` or `/settings`.
