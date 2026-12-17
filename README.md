# Crystal People

A small performance check-in tool for a team of about 20. Each month the manager scores everyone on output quality, attendance and teamwork (1–5) and leaves a comment. Employees see their own history as a timeline and a chart, along with the goals agreed for the month.

Built with Next.js (App Router), Supabase Postgres and Google Gemini.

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
| `GEMINI_API_KEY` | Google AI Studio |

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

More detail is in `docs/` (coming soon).
