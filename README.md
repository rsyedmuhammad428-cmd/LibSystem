# LibraSys: Library Management System

A DBMS project: a normalized PostgreSQL database, an Express API and a React interface.

Librarians manage the catalogue, issue and return books, and collect fines. Members search the catalogue and follow their own loans.

## Run it

```bash
npm install
npm install --prefix client
npm run dev
```

Copy `.env.example` to `.env` first if you don't have one, and set `JWT_SECRET`. Then open http://localhost:5173.

You don't need to install a database. Without a `DATABASE_URL`, the app runs PostgreSQL inside the Node process (PGlite), stores it in `data/`, and fills it with demo data the first time.

| Demo account | Email | Password |
|---|---|---|
| Librarian | admin@example.com | password123 |
| Member | student@example.com | password123 |

## Use a PostgreSQL server

Set `DATABASE_URL` in `.env` to a Neon, Supabase or local PostgreSQL (14 or newer) connection string. The tables are created at startup. Then add either demo data or your own librarian:

```bash
npm run db:seed
npm run create-admin -- "Full Name" you@example.com "a strong password"
```

This project is linked to Neon: `neon.ts` declares the services, and `neon deploy` writes `DATABASE_URL` (pooled, for the app) and `DATABASE_URL_UNPOOLED` (direct, for creating tables) to `.env`.

In production (`NODE_ENV=production`) `DATABASE_URL` is required. Build with `npm run build` and start with `npm start`. Don't load the demo accounts there.

## Deploy on Vercel

`vercel.json` deploys two services on one domain: `app` (Express) answers `/api/*`, and `client` (React) answers everything else. Set `DATABASE_URL` and a `JWT_SECRET` of at least 32 characters in the project's environment variables.

Vercel doesn't create tables at startup. After changing `db/schema.sql`, run `npm run db:migrate` with that database in your `.env`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | API on port 5000 and the interface on port 5173, both reloading on change |
| `npm test` | API and database tests against a temporary in-memory database |
| `npm run build` | Build the interface into `client/dist`, which `npm start` serves |
| `npm run db:migrate` | Create or update the tables, views and triggers |
| `npm run db:seed` | Add demo data, only if the database is empty |
| `npm run create-admin` | Create a librarian account |
| `npm run migrate:mongo` | Copy users, books and loans from `MONGO_URI` into an empty database. MongoDB is only read |

## Where things are

- `db/schema.sql`: tables, constraints, indexes, views, function and triggers
- `docs/DATABASE.md`: ER diagram, normalization and example queries
- `controllers/`, `routes/`, `middleware/`: the API
- `client/src/`: the interface

The library photo is from [Unsplash](https://images.unsplash.com/photo-1507842217343-583bb7270b66), free to use under the Unsplash License.
