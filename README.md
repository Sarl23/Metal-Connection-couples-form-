# Mental Conexión · Couples Form

Compatibility forms for couples. An admin builds scored forms and shares them with a couple;
each partner answers separately and the admin compares both results.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- Supabase: Auth, Postgres and Row Level Security

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in the Supabase values
npm run dev                  # http://localhost:3000
```

| Variable                        | Where it is used                                                   |
| ------------------------------- | ------------------------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`      | Browser and server                                                 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser and server (publishable key, limited by RLS)               |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server only (`src/lib/supabase/admin.ts`). Bypasses RLS            |
| `SUPABASE_JWKS_URL`             | Server only. Reserved for verifying access tokens outside Supabase |

`.env.local` is git-ignored. Never commit real keys and never prefix the service role key with
`NEXT_PUBLIC_`.

### Database

The schema lives in `supabase/migrations/`. Apply it to a hosted project with
`npx supabase link` followed by `npx supabase db push`, or paste the migration into the SQL
editor.

To work against a local Supabase (needs Docker):

```bash
npm run db:start   # prints the local URL and keys for .env.local
npm run db:reset   # re-applies every migration
```

### Creating an admin

Every sign-up is a `customer`. Promote an account from the SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'someone@example.com';
```

## Project structure

```
src/
  proxy.ts               Session refresh and redirects by session/role
  app/
    page.tsx             Public landing page
    login/, signup/      Auth pages
    auth/confirm/        Email confirmation callback
    actions/auth.ts      Server actions: login, signup, logout
    admin/               Admin area (layout + summary, forms, couples)
    dashboard/           Customer area
  components/            Shared UI
  lib/
    auth.ts              getProfile / requireRole (server)
    navigation.ts        Role homes and safe post-login redirects
    supabase/            Server (RLS), admin (service role) and env helpers
    types.ts             Database row types
supabase/migrations/     SQL schema and RLS policies
```

## Roles and access

| Area                | `admin`    | `customer`     | Signed out |
| ------------------- | ---------- | -------------- | ---------- |
| `/`                 | yes        | yes            | yes        |
| `/login`, `/signup` | → `/admin` | → `/dashboard` | yes        |
| `/admin/*`          | yes        | → `/dashboard` | → `/login` |
| `/dashboard/*`      | → `/admin` | yes            | → `/login` |

Access is enforced in three places: `src/proxy.ts` (redirects), `requireRole` in each protected
layout, and RLS in the database, which is the one that protects the data.

## Data model

| Table              | Purpose                                                           |
| ------------------ | ----------------------------------------------------------------- |
| `profiles`         | One row per auth user, with the `role`                            |
| `forms`            | A form, `draft` or `published`                                    |
| `questions`        | Questions of a form: `likert`, `single_choice` or `ranked_choice` |
| `question_options` | Options of a choice question, each with a `score`                 |
| `couple_sessions`  | A form shared with one couple through a `share_code`              |
| `submissions`      | One per partner and session, with `total_score` and `max_score`   |
| `answers`          | One per question answered (`likert_value` and computed `score`)   |
| `answer_options`   | Options chosen in an answer, with their `rank`                    |

Partners join with `join_couple_session(code)` and finish with `submit_submission(id)`. The
second one validates the answers, computes the scores and moves the session to `partial` or
`completed`, so a respondent can never write a score.

## Scripts

| Script              | What it does        |
| ------------------- | ------------------- |
| `npm run dev`       | Dev server          |
| `npm run build`     | Production build    |
| `npm run lint`      | ESLint              |
| `npm run typecheck` | Route types + `tsc` |
| `npm run format`    | Prettier            |
| `npm run db:start`  | Local Supabase      |

Commits follow Conventional Commits (checked by commitlint). Feature branches target `dev`;
`master` is production.
