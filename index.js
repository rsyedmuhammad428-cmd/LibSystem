require('dotenv').config({ quiet: true });
const app = require('./app');
const db = require('./config/db');
const { seedDemo } = require('./db/seed');

const PORT = process.env.PORT || 5000;

const start = async () => {
    if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET must be set in .env');
    if (process.env.JWT_SECRET.length < 32) {
        console.warn('Warning: JWT_SECRET is short. Use at least 32 random characters before deploying.');
    }

    const { embedded } = await db.connect();
    console.log(embedded
        ? 'Database: embedded PostgreSQL (set DATABASE_URL to use a server)'
        : 'Database: PostgreSQL server');

    // First local run: fill the empty embedded database so there is something to see.
    if (embedded && await seedDemo()) console.log('Demo data added. Sign-in details are in README.md');

    const server = app.listen(PORT, (err) => {
        if (err) throw err;
        console.log(`Server is running on port ${PORT}`);
    });
    const stop = () => server.close(() => db.close().then(() => process.exit(0)));
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
};

start().catch((err) => {
    console.error('Could not start:', err.message);
    process.exit(1);
});
