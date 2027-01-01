# Elevate 2027 — Independent personal tracker

This is the migration of the existing private Elevate 2027 ChatGPT Site to a standard React + Vite PWA, Cloudflare Worker, D1 (SQLite) and Cloudflare Access. The source includes Shashank's original goals, flexible wants/needs, affirmations, daily logs, monthly reviews, savings and JSON backup compatibility. No actual personal activity records or account credentials are bundled.

## Quick start (Windows, macOS, Linux)

Install Node.js 22+ (Node 24 LTS recommended), then open the extracted project in VS Code.

```bash
npm ci
npm test
npm run dev
```

Open the local Vite URL printed in the terminal. Development mode deliberately uses **browser-local storage** and does not require cloud credentials. This mode is for testing or local-only use. No cross-device sync, browser-level login, or protection from other people using your browser profile. Export backups regularly.

### Optional: installable offline / local-only build

```bash
npm run build:local
npm run preview
```

Open the printed localhost URL and install the PWA through your browser's install menu. It can cache its app shell after first successful load and uses local browser storage for records. On mobile, a trusted HTTPS origin is required for installation/service workers (localhost is permitted for desktop development); use a personally controlled private HTTPS host if you choose local-only mode on a phone. **Do not publish this personalized static build to a public host**: the code contains your initial personal goals. Do not confuse local-mode records with cloud-mode records; export/import to transfer them.

## Private Git repository

Create a **private** GitHub repository called `elevate-2027`. Do not commit activity backups, passwords, API tokens, config containing sensitive values, or database snapshots. The ZIP contains no source Git metadata or ChatGPT deployment credentials.

```bash
git init -b main
git add .
git commit -m "Migrate Elevate 2027 to independent PWA"
git remote add origin https://github.com/YOUR_USERNAME/elevate-2027.git
git push -u origin main
```

GitHub authentication is separate; use your browser or GitHub CLI on your own machine. Never paste tokens into a chat or commit them. Repository visibility should remain private.

## Deploy to your own Cloudflare account

This app is a personal-scale project. Cloudflare Workers and D1 have free plans with usage limits. Charges and availability are governed by Cloudflare, not ChatGPT. This is not a promise of free hosting indefinitely.

1. Sign in at https://dash.cloudflare.com/ with an account you control. Create a Workers subdomain when prompted.
2. In your project's terminal, authorize Wrangler on your own machine.

```bash
npx wrangler login
npx wrangler whoami
npx wrangler d1 create elevate-2027
```

3. Copy the returned D1 database UUID to the `database_id` value in `wrangler.jsonc`. Confirm that the binding is named `DB`. If Wrangler offers to add the binding, check that it replaces the placeholder rather than creating a duplicate.
4. Apply the shipped schema and deploy the cloud build.

```bash
npx wrangler d1 migrations apply elevate-2027 --remote
npm run deploy
```

The first deployment intentionally returns a 401 response (private by default) because Access identity settings are not yet configured. This prevents unauthorized visitors from reading the app shell or its data. Do not disable the authentication check to make the app work.

5. In Workers & Pages, select the new worker. Enable **Cloudflare Access** for the production `workers.dev` URL (not just preview URLs). Create the required Zero Trust team if you do not have one. Set an **Allow** policy limited to your own email; enable One-time PIN or your preferred identity provider. Avoid any Everyone / bypass policy. Preview URLs remain disabled in config.
6. In Cloudflare Zero Trust > Access > Applications, locate the generated/self-hosted application for this Worker. Copy its application Audience (AUD) tag and the team domain (e.g. `myteam.cloudflareaccess.com`). Set three variables in `wrangler.jsonc`:
   - `ACCESS_TEAM_DOMAIN`: exact team domain without scheme or trailing slash
   - `ACCESS_AUD`: application audience tag
   - `OWNER_EMAIL`: your exact allowed email address
   These are deployment configuration identifiers, not API secrets, but keep your repository private. You may instead set values in Cloudflare Variables and Secrets, taking care that subsequent Wrangler deploys preserve them.
7. Run `npm run deploy` again. Open the exact `workers.dev` URL printed by Wrangler, authenticate as the owner, and verify the top bar displays **All changes saved**. In a signed-out/private browser verify that the URL requires login and that the API cannot return data without authentication.
8. Save a disposable test habit or journal on the new app, refresh and verify persistence, then revert it. Do not delete the original ChatGPT site.

Cloudflare Access verifies the user before requests arrive; the Worker additionally validates the RS256 Access JWT (issuer, audience, expiry, identity and exact owner email) for every API and asset request. D1 queries use bound parameters and are restricted to the owner. Unauthenticated and cross-origin writes fail closed.

### Automatic Cloudflare deployments

For the existing `elevate-2027-cloudflare` Worker, connect the private GitHub repository under Settings → Builds. Set production branch to `main`, keep builds enabled, set build command to `npm run build`, deploy command to `npx wrangler deploy`, and root directory to `/`. After connecting, a new push to `main` starts the first build. Check the deployment/build history for success before opening the production URL. Do not roll back to a pre-authentication configuration or disable Access if login is pending.

## Migrate your existing records

1. Open your original Elevate Site at https://elevate-2027-shashank.closedcactus4096.chatgpt.site.
2. Review → **Export my data**. Keep the JSON file privately.
3. Open the new app (cloud or local-only, depending on your choice). Go to Review → **Import JSON backup**.
4. Select the file. Verify the number of rows and confirm import.
5. Refresh. Compare tracked days, savings totals, goals, and recent entries with the original app. The new app keeps any pre-existing keys unchanged and imports only missing records. If you previously created test entries in the target app, they will be skipped; import into the fresh deployment before daily use. If interrupted, repeat the same backup safely.
6. After verifying, bookmark the new URL / choose **Add to Home screen** or **Install app** from mobile Chrome. Never delete the old site until the imported data has been verified.

Your data is not automatically available in the exported source. The JSON backup is the transfer method. Save monthly backups outside the browser; clearing browser data removes local-only records. Cloud mode requires internet and Access login for live data; it caches only static assets, never API records, and does not queue offline writes across reloads. Wait for saved status before closing the app.

## Update the application

Edit local source in VS Code, run `npm test && npm run build`, commit to your private GitHub repository, and run `npm run deploy` to publish to Cloudflare. This is a standard independent app, not a ChatGPT Sites project.

## Verification performed during migration

- Existing UI source recovered from the latest published site commit.
- TypeScript and Vite production build.
- Automated tests for signed JWT validation (wrong owner/audience, expiry, forged header), unauthenticated and cross-origin request rejection, SQLite record persistence, previous backup format and non-destructive re-import.
- No live Cloudflare account deployment or real owner login verified yet; those require your account, database and Access settings.

## References (official)

- https://developers.cloudflare.com/workers/static-assets/
- https://developers.cloudflare.com/workers/configuration/routing/workers-dev/
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- https://developers.cloudflare.com/workers/wrangler/commands/d1/
- https://developers.cloudflare.com/d1/platform/pricing/
