// npm run create-admin -- "Full Name" email@example.com "a strong password"
require('dotenv').config({ quiet: true });
const db = require('../config/db');
const { createUser } = require('../db/users');

(async () => {
    const [name, email, password] = process.argv.slice(2);
    await db.connect();
    const user = await createUser({ name, email, password, role: 'admin' });
    console.log(`Librarian account created for ${user.email}`);
    await db.close();
})().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
