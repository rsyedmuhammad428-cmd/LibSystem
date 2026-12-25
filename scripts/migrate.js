// npm run db:migrate: apply db/schema.sql. Safe to run again.
require('dotenv').config({ quiet: true });
const db = require('../config/db');

(async () => {
    await db.connect();
    console.log('The database schema is up to date.');
    await db.close();
})().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
