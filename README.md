# was-at

Self-hosted visit tracker. Your iPhone logs a visit when you arrive somewhere; the site shows streaks and a calendar.

Next.js 16 · Bootstrap 5 · PostgreSQL

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fsukar0972%2Fwas-at&project-name=was-at&repository-name=was-at&env=JWT_SECRET&envDescription=A+long+random+string+used+to+sign+logins+%28e.g.+openssl+rand+-hex+32%29&products=%5B%7B%22type%22%3A%22integration%22%2C%22protocol%22%3A%22storage%22%2C%22productSlug%22%3A%22neon%22%2C%22integrationSlug%22%3A%22neon%22%7D%5D)

## Run with Docker

```bash
git clone https://github.com/sukar0972/was-at && cd was-at
cp .env.example .env   # set JWT_SECRET (openssl rand -hex 32)
docker compose up -d   # http://localhost:3000
```

Open the site and create the admin account. Data lives in the `db-data` volume. Update with `git pull && docker compose up -d --build`.

## Run without Docker

```bash
npm install
cp .env.example .env   # set JWT_SECRET and DATABASE_URL
npm run dev            # or: npm run build && npm start
```

**Vercel:** use the button above. It adds a free Neon Postgres database and asks for `JWT_SECRET`. Tables are created automatically.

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
