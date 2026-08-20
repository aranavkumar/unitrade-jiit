# UniTrade — the private campus marketplace for JIIT Noida

UniTrade lets **verified JIIT Noida students** (`*@mail.jiit.ac.in` only) buy and
sell second-hand books, stationery, and hostel essentials with each other,
chat about a listing, and arrange an on-campus, in-person handover. There is
no online payment in this version — trades are settled directly between
students.

---

## 1. Architecture

- **Next.js 14 (App Router) + TypeScript** — server components for
  data-heavy pages, client components for interactive forms/chat.
- **Tailwind CSS** with a small custom design system (`trade-ticket` card
  motif, navy/gold palette) in `src/app/globals.css` and `tailwind.config.ts`.
- **Supabase**
  - **Auth** — 8-digit email OTP + Google OAuth.
  - **Postgres** — normalized schema, see `supabase/migrations/0001_init.sql`.
  - **Row Level Security** on every table — the database is the real
    security boundary, not the UI.
  - **Storage** — a `listing-images` bucket for photos.
  - **Realtime** — Postgres changefeeds power the live chat and unread
    message badge.
- **`src/middleware.ts`** runs on every request to a protected route
  (`/marketplace`, `/sell`, `/listing`, `/cart`, `/messages`, `/orders`,
  `/profile`, `/admin`, `/onboarding`) and:
  1. Redirects signed-out users to `/login`.
  2. Re-checks that the session's **verified** email ends in
     `@mail.jiit.ac.in` — if not, it signs the user out and redirects to
     `/login?denied=1`. This is what makes Google OAuth safe: Google's own
     "hosted domain" UI hint is never trusted as the actual gate.
  3. Gates `/admin` behind membership in `admin_roles`.
  4. Gates every other route behind a completed onboarding profile.

## 2. Security approach — why JIIT-only is enforced in three places

1. **Frontend**: instant validation on the login form (`src/lib/supabase/domain.ts`)
   so students get immediate feedback — this alone proves nothing.
2. **Server**: `src/middleware.ts` and `src/app/auth/callback/route.ts`
   independently re-check the verified email server-side on every request
   and immediately after OAuth exchange, before a usable session/profile is
   created.
3. **Database**: every table's Row Level Security policies call
   `public.is_verified_jiit_user()`, a `security definer` SQL function that
   re-derives the check from the request's JWT — so even a direct call to
   the Supabase REST/JS API, bypassing the Next.js app entirely, is still
   blocked. This is the layer that actually matters; the other two are
   defense-in-depth and UX.

Other security details:
- `profiles` (which holds enrollment number, phone number, personal email)
  can only be **read directly by its owner** (or an admin) — RLS is
  row-level, not column-level, so "hide 3 columns from other students" isn't
  expressible as a table policy. Instead, a `public_profiles` view exposes
  only the safe subset (`display_name`, `full_name`, `avatar_url`,
  `created_at`) and is what listings/chat/profile-of-others screens embed.
- Only the two participants of a `conversations` row can read or write its
  `messages`.
- A listing can only be edited/paused/deleted/marked-sold by its `seller_id`.
- Accepting one `trade_request` on a listing auto-declines the other pending
  requests and flips the listing to `reserved` (`handle_trade_request_accept()`
  trigger) — this is what prevents a double-sale.
- `reports` + `/admin` give a minimal moderation loop: reported listings can
  be pulled from the marketplace (`status = 'removed'`) without deleting the
  underlying row.

## 3. Environment variables

Copy `.env.example` to `.env.local` and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=            # Project Settings -> API -> Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=       # Project Settings -> API -> anon public key
SUPABASE_SERVICE_ROLE_KEY=           # Project Settings -> API -> service_role key (server only, never expose to the client)
NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN=mail.jiit.ac.in
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## 4. Supabase project setup

1. Create a project at supabase.com (or run `supabase start` locally with
   the Supabase CLI).
2. Apply the schema:
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push          # applies supabase/migrations/*.sql
   ```
   Or paste the contents of `supabase/migrations/0001_init.sql` and
   `0002_storage_and_notify.sql` into the SQL editor, in that order.
3. **Auth settings** (Authentication -> Providers):
   - Enable the **Email** provider.
   - In **Authentication → Email Templates → Magic Link**, replace the
     magic-link template with an OTP template that uses `{{ .Token }}` (do
     not use `{{ .ConfirmationURL }}`). For example: `Your UniTrade sign-in
     code is {{ .Token }}`.
   - Configure the Auth server's email OTP length as **8**. For local
     Supabase, set `mailer_otp_length = 8` under `[auth]` in
     `supabase/config.toml`; configure the equivalent setting in your hosted
     Auth environment. The client only accepts exactly eight digits.
   - Enable **Google** provider, add your OAuth client ID/secret.
   - Authentication -> URL Configuration: set the Site URL and add
     `http://localhost:3000/auth/callback` (and your production URL's
     equivalent) as a Redirect URL.
4. Storage: migration `0002` creates the `listing-images` bucket and its
   policies automatically — no manual step needed.
5. (Optional) Seed demo data: `supabase db reset` runs the migrations and
   then `supabase/seed.sql`, which creates 3 demo students and 10 sample
   listings so the marketplace isn't empty. **`seed.sql` inserts directly
   into `auth.users`, which only works against a local Supabase instance
   (`supabase start`) — hosted projects don't allow writing to `auth.users`
   this way.** For a hosted demo, sign up 2–3 real accounts through the app
   instead and create listings by hand.
6. **Make yourself an admin** (for `/admin`):
   ```sql
   insert into public.admin_roles (user_id) values ('<your-auth-user-id>');
   ```

## 5. Run locally

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`.

## 6. Removing seed data

Delete `supabase/seed.sql`, or simply don't run `supabase db reset` /
`supabase db seed` against a project you don't want demo data in. The seed
file is not applied by `supabase db push`.

## 7. Deploying

- Push this repo to GitHub and import it into Vercel (or any Next.js host).
- Set the same environment variables from `.env.example` in your host's
  dashboard, with `NEXT_PUBLIC_SITE_URL` set to your production URL.
- Add `https://<your-domain>/auth/callback` to Supabase's allowed redirect
  URLs.
- Point Google OAuth's "Authorized redirect URIs" (in Google Cloud Console)
  at `https://<your-supabase-project>.supabase.co/auth/v1/callback`.

## 8. Community rules (shown in-product copy, for reference)

- No prohibited items (nothing illegal, hazardous, or against hostel/campus
  policy).
- No scams, counterfeit goods, or misrepresented condition.
- No harassment of buyers or sellers.
- Meet in public, well-lit campus locations for handovers — never in a
  private room with someone you don't know.
- Report anything that feels off using the flag icon on a listing.

## 9. Known limitations / notes for whoever picks this up

- **PostgREST view embedding**: queries like
  `seller:public_profiles!listings_seller_id_fkey(*)` rely on PostgREST's
  ability to traverse a foreign key through a simple view. This works on
  current Supabase-hosted PostgREST, but if you see embedding errors after
  a Supabase platform upgrade, the fallback is to embed `profiles` directly
  and manually strip `phone_number` / `enrollment_number` / `personal_email`
  in the client mapping step (never trust the client for this — just avoids
  needing the view for embedding while keeping the RLS-side lockdown as-is).
- Online payments are intentionally out of scope for v1, per the product
  brief — pickup/payment is arranged in the chat, off-platform.
- Image moderation is manual via the report flow; there's no automated
  content scanning of uploaded photos.
- Rate limiting on listing/message creation is not implemented at the app
  layer; Supabase's platform-level rate limits apply. For production, add a
  Postgres function + trigger or an edge function to cap creation rate per
  user if abuse becomes a concern.
