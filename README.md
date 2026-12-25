# LibraSys – Library Management System

A full-stack **Library Management System** built as a DBMS project using PostgreSQL, Express.js, and React. It provides book management, member accounts, borrowing, returns, fine calculation, and database activity tracking.

## ✨ Features

- **Book Management:** Add, update, delete, and search books.
- **Member Management:** Manage librarian and member accounts.
- **Book Borrowing:** Issue and return books with due-date tracking.
- **Fine Management:** Automatically calculate overdue fines.
- **Role-Based Access:** Separate Admin and Member dashboards.
- **Relational Database:** Normalized PostgreSQL database with primary and foreign keys.
- **Audit Logging:** Track database operations and activity.
- **Database Visualization:** Interactive relational diagram with automatic activity updates.

## 🛠️ Tech Stack

- **Frontend:** React, JavaScript, CSS
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL / PGlite
- **Authentication:** JWT
- **Database Hosting:** Neon PostgreSQL

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm

### Installation

```bash
git clone YOUR_REPOSITORY_URL
cd LibraSys

npm install
npm install --prefix client
```

Copy `.env.example` to `.env` and configure your JWT secret:

```env
JWT_SECRET=your_secure_secret
```

### Run the Application

```bash
npm run dev
```

Open: http://localhost:5173

No separate database installation is required. Without `DATABASE_URL`, the application uses embedded PostgreSQL through PGlite and stores data in the `data/` directory.

## 🔐 Demo Accounts

| Role | Email | Password |
|---|---|---|
| Librarian | admin@example.com | password123 |
| Member | student@example.com | password123 |

**Note:** Demo credentials are for local development only. Do not use them in production.

## 🗄️ PostgreSQL Server Setup

To connect an external PostgreSQL database, add its connection string to `.env`:

```env
DATABASE_URL=postgresql://username:password@host/database?sslmode=require
```

Supported options include Neon, Supabase, and local PostgreSQL 14+.

Initialize the database with demo data:

```bash
npm run db:seed
```

Or create your own librarian account:

```bash
npm run create-admin -- "Full Name" you@example.com "a strong password"
```

In production, `DATABASE_URL` is required. Build and start the application using:

```bash
npm run build
npm start
```

Do not load demo accounts into production.

### Deploy on Vercel

`vercel.json` deploys two services on one domain: `app` (Express) answers `/api/*`, and `client` (React) answers everything else.

1. Leave the Vercel project's **Root Directory** empty.
2. Set `DATABASE_URL` and a `JWT_SECRET` of at least 32 characters in **Environment Variables**.
3. Vercel doesn't create tables at startup. Run `npm run db:migrate` with that database in your `.env` before the first deployment and after changing `db/schema.sql`.

## 🧪 Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start the API and React development server |
| `npm test` | Run API and database tests |
| `npm run build` | Build the production frontend |
| `npm start` | Start the production application |
| `npm run db:migrate` | Create or update tables, views, and triggers |
| `npm run db:seed` | Populate an empty database with demo data |
| `npm run create-admin` | Create a librarian account |
| `npm run migrate:mongo` | Migrate users, books, and loans from MongoDB |

## 📂 Project Structure

```text
LibraSys/
├── client/              # React frontend
├── controllers/         # API controllers
├── routes/              # Express routes
├── middleware/          # Authentication and authorization
├── db/
│   └── schema.sql       # Database schema
├── docs/
│   └── DATABASE.md      # Database documentation
├── data/                # Local database storage
├── .env.example
├── package.json
└── README.md
```

## 🧩 Database Design

The database contains 10 relational tables:

- `users`
- `publishers`
- `categories`
- `authors`
- `books`
- `book_authors`
- `book_copies`
- `loans`
- `fines`
- `audit_log`

Database concepts implemented include:

- Normalization (1NF, 2NF, and 3NF)
- Primary and foreign keys
- One-to-many and many-to-many relationships
- Constraints and indexes
- Views and stored functions
- Triggers and audit logging
- Transactions and concurrency control

See [`docs/DATABASE.md`](docs/DATABASE.md) for the ER diagram, normalization details, and example SQL queries.

## 🖼️ Library Image

The library image is sourced from [Unsplash](https://images.unsplash.com/photo-1507842217343-583bb7270b66) and used under the Unsplash License.

## 👨‍💻 Author

**Syed Muhammad Raza Zaidi**

- GitHub: [@rsyedmuhammad428-cmd](https://github.com/rsyedmuhammad428-cmd)

---

⭐ If you find this project useful, consider giving it a star!
