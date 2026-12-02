# was-at

Self-hosted visit tracker. Your iPhone logs a visit when you arrive somewhere; the site shows streaks and a calendar.

Next.js 16 · Bootstrap 5 · PostgreSQL

## Run

```bash
npm install
cp .env.example .env   # set DATABASE_URL and JWT_SECRET
npm run dev            # http://localhost:3000
```

Open the site and create the admin account. Tables are created automatically.

Production: `npm run build && npm start`. On Vercel, import the repo and set `DATABASE_URL` and `JWT_SECRET`.

## iPhone setup

1. In the app, open **Shortcut setup** on a location and generate your token (shown once).
2. In Shortcuts: **Automation → + → Arrive**, pick the place, **Run Immediately**.
3. Add **Get Contents of URL**:
   - URL: `https://your-site/api/visits/hit`
   - Method: `POST`
   - Header: `Authorization: Bearer <token>`
   - JSON body: `name` = the place (e.g. `Gym`)

Make one automation per place with the same token; only `name` changes. Unknown names create a location. Repeats within 30 minutes are ignored.

## Sign-up

Admins choose under **Users → Sign-up**: closed (admins add users), invite links (expiring), or open.
