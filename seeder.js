// npm run db:seed: add demo data to an EMPTY database. Never deletes anything.
require('dotenv').config({ quiet: true });
const db = require('./config/db');
const { seedDemo } = require('./db/seed');

(async () => {
    await db.connect();
    console.log(await seedDemo() ? 'Demo data added.' : 'The database already has data, so nothing was changed.');
    await db.close();
})().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
