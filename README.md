# The S Buildbook

A public career-building and personal execution platform transforming six structured worksheets into a private digital operating system backed by **Supabase Authentication**, **Supabase PostgreSQL with Row Level Security (RLS)**, and a separate role-gated **Admin Console**.

> **Zero Firebase.** This project uses Supabase exclusively.

## Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Recharts, jsPDF
- **Backend & Database:** Supabase Auth + PostgreSQL (20 tables with RLS)
- **Serverless / Privileged API:** `netlify/functions/api.ts` (Netlify) and `server.ts` (local/Node Express)
- **Hosting:** GitHub → Netlify

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Fill in your Supabase project credentials:
   - `VITE_SUPABASE_URL` — Public project URL from Supabase Settings → API
   - `VITE_SUPABASE_ANON_KEY` — Public anon key (enforced by RLS)
   - `SUPABASE_URL` — Same project URL (server-side only)
   - `SUPABASE_SERVICE_ROLE_KEY` — Service role secret (**server-side only, never prefix with `VITE_`**)
4. Run the local server:
   ```bash
   npm run dev
   ```

## Supabase Database Setup

1. Create a new Supabase project.
2. Open **SQL Editor** and run the full migration file:
   `supabase/migrations/001_initial_schema.sql`
   This creates all 20 relational tables, indexes, triggers (`handle_new_user`), strict RLS policies on every table, and static reference rows (worksheet catalog, achievement definitions, default XP config, level thresholds, and landing copy). **No fake users or sample personal answers are inserted.**
3. Open **Authentication → URL Configuration**:
   - Set **Site URL** to your production Netlify URL (or `http://localhost:3000` for local dev).
   - Add both `http://localhost:3000/**` and `https://your-site.netlify.app/**` to **Redirect URLs**.

## Assigning the First Administrator

Public registration always assigns the `user` role. To promote the website owner:

1. Register your owner account normally through the live **Create Account** page and confirm your email.
2. Open Supabase **SQL Editor**, edit `supabase/seed_admin.sql` with your registered email address, and run it.
3. Refresh the application — the **Open Admin Console** button appears in the bottom of the workspace sidebar.

## GitHub → Netlify Deployment

1. Push this repository to GitHub (`.env` is ignored automatically via `.gitignore`).
2. In Netlify, choose **Add new site → Import an existing project** and select the repository.
3. `netlify.toml` configures:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
   - `/api/*` rewrite to `/.netlify/functions/api/:splat`
   - SPA fallback to `/index.html`
4. Add environment variables in **Netlify → Site Configuration → Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ALLOWED_ORIGIN` (optional, set to your Netlify origin)
5. Trigger a deploy and verify registration, email confirmation, worksheet autosave, project shipping, and admin login.

## Security Testing Checklist

- [ ] Confirm unconfigured builds show the setup notice and do **not** fake login or saves.
- [ ] Register two separate standard users (`User A`, `User B`) and verify neither can read or edit the other's worksheets, tasks, projects, reflections, or streaks.
- [ ] Confirm `User A` cannot update `user_roles` or `profiles.status` from the browser client.
- [ ] Confirm `/api/admin/overview` returns `401` without a token and `403` for a standard user JWT.
- [ ] Confirm `/api/admin/user-data/:userId` returns `privateContent: null` when `user_consents.allow_admin_workspace_inspection` is `false`.
- [ ] Toggle inspection consent on inside `User A`'s Account Settings, inspect from Admin Console, verify the audit log entry appears inside **both** the Admin Audit Log and `User A`'s Account Settings.
- [ ] Verify `SUPABASE_SERVICE_ROLE_KEY` never appears in built `dist/` files.
- [ ] Test **Account Deletion** from Account Settings on a test account and confirm cascading removal.
