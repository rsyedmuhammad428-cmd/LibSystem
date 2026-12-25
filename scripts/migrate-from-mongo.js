// npm run migrate:mongo: copy users, books and loans from MONGO_URI into an EMPTY PostgreSQL
// database. MongoDB is only read, never changed. All or nothing: any error rolls back.
require('dotenv').config({ quiet: true });
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const db = require('../config/db');
const { insertBook } = require('../db/books');

const day = (value) => new Date(value).toISOString().slice(0, 10);

(async () => {
    if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set');
    await db.connect();
    const [{ used }] = await db.query('SELECT EXISTS (SELECT 1 FROM users) OR EXISTS (SELECT 1 FROM books) AS used');
    if (used) throw new Error('PostgreSQL already has data. Point DATABASE_URL (or PGLITE_DIR) at an empty database first.');

    await mongoose.connect(process.env.MONGO_URI);
    const read = (name) => mongoose.connection.db.collection(name).find().toArray();
    const [users, books, loans] = await Promise.all([read('users'), read('books'), read('transactions')]);

    // The old app gave auto-registered members this shared, guessable password.
    const locked = new Set();
    for (const u of users) {
        if (await bcrypt.compare('generated_password', u.password)) {
            u.password = await bcrypt.hash(crypto.randomUUID(), 10);
            locked.add(u.email);
        }
    }

    const skipped = [];
    await db.transaction(async (query) => {
        const userIds = new Map();
        for (const u of users) {
            const [{ id }] = await query(
                `INSERT INTO users (name, email, password_hash, role, contact, created_at)
                 VALUES ($1, $2, $3, $4, $5, $6) RETURNING user_id AS id`,
                [u.name, u.email.trim().toLowerCase(), u.password, u.role, u.contact || null, u.createdAt || new Date()]
            );
            userIds.set(String(u._id), id);
        }

        const copies = new Map();
        for (const b of books) {
            const open = loans.filter((l) => String(l.book) === String(b._id) && l.status === 'Issued').length;
            const id = await insertBook(query, {
                title: b.title, isbn: b.ISBN.trim(), publisher: b.publication.trim(), category: b.genre.trim(),
                publishedOn: day(b.publicationDate),
                authors: [...new Set(b.author.split(',').map((a) => a.trim()).filter(Boolean))],
                totalCopies: Math.max(b.totalCopies, open, 1)
            });
            const rows = await query('SELECT copy_id AS id FROM book_copies WHERE book_id = $1 ORDER BY copy_no', [id]);
            copies.set(String(b._id), { all: rows.map((r) => r.id), used: 0 });
        }

        // Closed loans first: a copy can hold only one open loan at a time.
        const closedFirst = loans.toSorted((x, y) => (x.status === 'Issued') - (y.status === 'Issued'));
        for (const l of closedFirst) {
            const member = userIds.get(String(l.member));
            const shelf = copies.get(String(l.book));
            if (!member || !shelf) { skipped.push(String(l._id)); continue; } // book or member was deleted
            const returned = l.status === 'Returned';
            const [{ id }] = await query(
                'INSERT INTO loans (copy_id, member_id, issued_at, due_date) VALUES ($1, $2, $3, $4) RETURNING loan_id AS id',
                [shelf.all[returned ? 0 : shelf.used++], member, l.issueDate, day(l.dueDate)]
            );
            if (returned) {
                await query('UPDATE loans SET returned_at = GREATEST($2::timestamptz, issued_at) WHERE loan_id = $1',
                    [id, l.returnDate || l.updatedAt]);
            }
        }
    });

    console.log(`Copied ${users.length} users, ${books.length} books, ${loans.length - skipped.length} loans.`);
    if (skipped.length) console.log(`Skipped ${skipped.length} loans whose book or member no longer exists: ${skipped.join(', ')}`);
    if (locked.size) console.log(`${locked.size} auto-registered members had a shared password and now need a new one.`);
    await mongoose.disconnect();
    await db.close();
})().catch((err) => {
    console.error('Migration failed, nothing was copied:', err.message);
    process.exit(1);
});
