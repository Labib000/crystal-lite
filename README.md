# Crystal People

A small performance check-in tool for a team of about 20. Each month the manager scores everyone on output quality, attendance and teamwork (1–5) and leaves a comment. Employees see their own history as a timeline and a chart, along with the goals agreed for the month.

Gemini helps along the way: it drafts review comments, sets up next month's goals, reads the whole team for patterns, and writes each person a short growth summary.

Built with Next.js (App Router), Supabase Postgres and Google Gemini.

## What it does

**Manager**
- **Overview:**
  - this month's progress, the team average, and the area to watch
  - a 6-month trend chart and a department chart
  - who needs attention and why, and shout-outs for people who improved
- **Team:** add, edit, archive and restore people; flag them (needs attention, top performer, probation, new joiner); reset passwords; open a profile with their full history.
- **Reviews:** this month's list with what's pending, a history of every review, and any of the last 12 months.
- **Goals:** every goal across the team, filterable by status, department and month.
- **Team pulse:** an AI read of the whole team (see below).

**Employee**
- **My overview:** latest scores and changes, a chart over time, the latest feedback, this month's goals, and a growth summary.
- **Timeline:** every review, month by month, with the goal results.
- **Goals:** what they're working on now and how past goals went.

Every chart has a "View as table" switch.

## How goals work

Goals run as a monthly loop:

1. **Setting goals:** while writing someone's review for a month, the manager adds up to 3 goals for the *next* month. They can type them, or click **Draft with AI** and keep or edit Gemini's suggestions, which aim at the person's weakest or falling area.
2. **Working on them:** the employee sees the goals on their overview and their Goals page under "Working on now".
3. **Checking in:** the next month's review asks how each goal went: Met, Partly, Missed or Still open. Gemini can suggest an answer with its reason, but the manager decides.
4. **Results:** they show up on the timeline, the Overview's goal record, Team pulse and the growth summary.

The review, the goal check-ins and the new goals are saved together by one database function (`save_review`), so a failure can't leave half of it saved.

## AI features

- **Draft with AI** (review page): the manager picks scores and jots rough notes ("late 3 times, great with new pickers"). Gemini returns:
  - a draft comment in the manager's voice
  - things to double-check, for example a score that doesn't match the notes, or an area that's been slipping
  - suggested goal check-ins
  - one or two goal ideas
- **Team pulse** (Growth → Team pulse): who's at risk, who's rising, notes per department, and suggested flags with an **Apply** button.
- **Growth summary** (employee overview): the trend, what's going well, one area to focus on, and 2–3 things to try this month.

**Ground rules**
- **The numbers come from code, the words from Gemini.** Trends, streaks and goal records are worked out in `src/lib` and handed over as facts. Gemini returns structured JSON, never free chat.
- **Gemini sees first names only.** No ids, emails or usernames are sent. People are sent as short keys, which the server maps back and checks.
- **Nothing changes without a click.** Drafts have to be used and saved; flags have to be applied.
- **Answers are cached** (`ai_cache`), so the same question doesn't use the free quota twice.
- **The app keeps working without Gemini.** Calls time out after 15 seconds. The review form then works by hand, Team pulse points to the Overview, and the growth summary quietly falls back to a rule-based one.

The default model is `gemini-3.5-flash-lite`, chosen because it's fast. Set `GEMINI_MODEL` to use another one.

## Running it locally

You need Node 20+ and a Supabase project.

```bash
npm install
cp .env.example .env.local     # fill in the values
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push --remote  # creates the tables and loads demo data
npm run dev
```

Then open http://localhost:3000. `GET /api/health` is a quick way to check the database connection.

| Variable | Where to find it |
|---|---|
| `SUPABASE_URL` | Supabase → Project Settings → Data API (just `https://<ref>.supabase.co`) |
| `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API Keys (secret key) |
| `APP_JWT_SECRET` | Any long random string (`openssl rand -base64 48`) |
| `APP_URL` | Where the app runs, used in reset emails (`http://localhost:3000` locally) |
| `SMTP_*`, `MAIL_FROM` | Any SMTP account for password reset emails (Gmail works with an app password). Locally you can leave these empty - the reset link gets printed in the terminal instead. |
| `GEMINI_API_KEY` | Google AI Studio → Get API key. Without it, the AI features say they're unavailable and everything else works. |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-3.5-flash-lite`. |

## Deploying on Vercel

1. Import the GitHub repo in Vercel. The defaults are fine for Next.js.
2. Under **Settings → Environment Variables**, add every variable from the table above. Set `APP_URL` to the Vercel address, e.g. `https://your-app.vercel.app`.
3. Vercel reads variables at build time, so after adding or changing one, go to **Deployments → ⋯ → Redeploy**.
4. Database changes aren't deployed by Vercel. When a new file appears in `supabase/migrations`, run `npx supabase db push --remote`.

## Demo logins

| User | Username | Password |
|---|---|---|
| Manager (Asha Menon) | `asha` | `Crystal@2026` |
| Any employee, e.g. Rahul Sharma | `rahul` | `Welcome@2026` |

You can also sign in with the email (`rahul@example.com`). Every employee uses their first name as the username.

## How it's put together

- The browser only talks to the Next.js API routes (`src/app/api`). Signing in returns a signed token, which the app keeps in `sessionStorage` - or in `localStorage` if you tick "Keep me signed in". Every API call sends it as a Bearer token.
- The API checks the token on every request, along with whether the account is still active. Changing or resetting a password signs out every other session.
- Row level security is switched on for every table with no policies, so the public Supabase keys can't read anything. Only the server, using the secret key, talks to the database.
- Passwords are bcrypt hashes (pgcrypto). Five wrong attempts lock the account for five minutes.
- Forgotten passwords: a one-time link is emailed and valid for 30 minutes. Only a hash of it is stored.
- The Gemini key lives only on the server (`src/lib/server/ai.ts`); the browser never sees it.

## Project layout

```
src/app              pages, plus api/ for the route handlers (api/ai/* for the Gemini features)
src/components       UI, grouped by area (reviews, team, overview, insights, me, ui)
src/lib              plain logic with no database: insights.ts, overview.ts, pulse.ts
src/lib/server       database, auth, email and the Gemini helper (ai.ts)
supabase/migrations  tables, demo data and database functions
```
