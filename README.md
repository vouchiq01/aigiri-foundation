# Aigiri Foundation website

Website, admin and donations for Aigiri Foundation, Bengaluru.

| Part | Made with | Runs on |
| --- | --- | --- |
| `frontend/` website and admin (`/admin`) | Next.js 16, React 19, Tailwind CSS 4, TypeScript | Vercel |
| `backend/` API, uploads, donations, Instagram and YouTube sync | Express 5, TypeScript, Zod | Render |
| Database and photo storage | Postgres and Storage | Supabase |

## Run it on your computer

Needs Node 22 or newer. No accounts or keys are needed: a small local database is created in `backend/.data`.

```bash
cd backend
npm install
npm run dev
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

- Website: http://localhost:3100
- Admin: http://localhost:3100/admin (the first visit asks you to create the owner login)

## How it works

- **Everything is editable.** `backend/src/content/schema.ts` lists every field of every page. That one list builds the admin forms, checks what is saved and shapes what the website shows. Add a field there and it appears in the admin; then use it in the page.
- **Live updates.** Saving clears the website's cache and tells open pages to refresh, normally within two seconds.
- **Undo.** Every save keeps the version before it, under "Older versions".
- **Instagram and YouTube.** Connected in the admin. New posts are picked up every 30 minutes.
- **Donations.** With no payment keys, donors scan a QR code (with the logo inside) or open their UPI app, then press "I have paid". The QR carries a donation number that shows in the bank statement, so an owner can match the gift and confirm it. Name, UPI reference and receipt details are optional. Only confirmed gifts appear in the moving bar and on the Wall of kindness, and only with the donor's name if they gave one. With Razorpay keys, payments are confirmed automatically.
- **Roles.** Editors change content and answer messages. Only owners see donations, payment details and people with access.
- **Two-step sign-in.** Required for everyone on the live site. See Security below.
- **Privacy.** PANs and access tokens are encrypted. Uploaded photos lose their location data. The public API never returns phone numbers, emails or PANs.

## Checks

```bash
cd backend && npm run typecheck && npm test
cd frontend && npm run typecheck && npm run build
```

After changing the starting content, run `npm run snapshot` in `backend/`. It refreshes the copy the website uses if the backend is unreachable during a build.

## Put it online

1. **Supabase.** Create a project (Mumbai region). Copy the *Session pooler* connection string, the project URL and the `service_role` key. Tables and the photo bucket are created on first start.
2. **Render.** New > Blueprint > this repository (`render.yaml`). Fill in `DATABASE_URL`, `DATABASE_CA`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SITE_URL` (the Vercel address). Render makes the three secrets.
3. **Vercel.** Import this repository, set the root directory to `frontend`, and add the five variables in `frontend/.env.example`. Copy `REVALIDATE_SECRET` from Render.
4. Open `https://YOUR-SITE/admin`, and create the owner login with the `ADMIN_SETUP_KEY` shown on Render. Do this straight away. Then delete `ADMIN_SETUP_KEY` from Render.
5. Point the domain to Vercel, then update `SITE_URL` on Render and `NEXT_PUBLIC_SITE_URL` on Vercel. Old Wix page addresses already redirect to the new pages.

Before launch, move Render off the free plan (it sleeps when quiet) and turn on Supabase backups.

### Connect Instagram

The account must be a Professional account (free, in the Instagram app). Then either:

- **Paste a token:** create an app at developers.facebook.com, add Instagram, choose "API setup with Instagram login", add the account, press *Generate token*, and paste it under Admin > Instagram and YouTube.
- **One-click login:** also set `INSTAGRAM_APP_ID` and `INSTAGRAM_APP_SECRET` on Render, and add `https://YOUR-SITE/admin/connections` as a redirect address in the Meta app.

Tokens renew themselves.

## Security

What protects the site:

| Risk | Protection |
| --- | --- |
| A stolen or guessed password | Two-step codes, 12-character passwords, common passwords refused, limits per visitor and per account |
| A stolen login cookie | Sessions end after 12 hours, or 3 idle hours, and can be ended from any device. Payment details, people and PANs ask for the password and code again |
| Someone changing the UPI ID | Owners only, asks for the password and code, sends an email, and older versions can be restored |
| Calling the backend directly | On the live site it answers only to the website, by a signed header |
| Bad code in a page | Links are checked, uploads re-encoded, SVG refused, and browsers are told which scripts may run |
| Someone wiping content | Deleted items and older versions can be brought back |
| A leaked database | Passwords are hashed; PANs, tokens and two-step keys are encrypted with a key that is not in the database |

`backend/test/security.test.ts` attacks each of these. Run it after any change to sign-in or donations.

**The accounts behind the site matter just as much.** Turn on two-step sign-in for GitHub, Vercel, Render, Supabase, Razorpay, the domain registrar, and the foundation's Gmail and Instagram.

**Lost phone:** use a recovery code. No codes: another owner presses *Lost phone* under People with access. The only owner, with no codes: run `npm run reset-two-step -- name@example.org` in `backend/` with the live `DATABASE_URL` and `DATABASE_CA`. Keep two owners so this is never needed.

**If someone gets in:** change the password, press *Sign out everywhere else*, check the UPI ID on the donate page and the list under People with access, then replace `REVALIDATE_SECRET` on Render and Vercel. Do not change `APP_SECRET`: it would make stored PANs unreadable.

## Before launch: confirm with the foundation

- [ ] Send ₹1 to the UPI ID on the donate page and check that it arrives in the right account.
- [ ] Chirasvi's age, treatment and goal, and the amount raised so far. The progress bar appears once the amount is filled in.
- [ ] Permission from each family to show their photo and medical details.
- [ ] YouTube channel link. The one on the old website does not open.
- [ ] Bank account details, if bank transfers should be shown.
- [ ] Founder's photo on the home page, the Education page text, and the UN goals.
- [ ] The two videos on the home page were made by supporters, not by the foundation. Keep or replace them.
- [ ] Privacy and refund policies, read by the foundation's accountant or lawyer.
- [ ] Two owners, each with two-step sign-in and printed recovery codes.
- [ ] Security emails arrive (`RESEND_API_KEY`, `NOTIFY_FROM`, `NOTIFY_TO`).
- [ ] 80G and 12AB certificates, uploaded under Reports and certificates.
