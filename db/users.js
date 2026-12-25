const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { HttpError } = require('../middleware/errorMiddleware');

/** Validate and insert a user. Only trusted callers (scripts) should pass a role. */
const createUser = async ({ name, email, password, contact, role = 'member' }) => {
    const cleanName = String(name ?? '').trim();
    const cleanEmail = String(email ?? '').trim().toLowerCase();
    if (!cleanName) throw new HttpError(400, 'Enter a name');
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) throw new HttpError(400, 'Enter a valid email address');
    if (typeof password !== 'string' || password.length < 8) {
        throw new HttpError(400, 'Use a password of at least 8 characters');
    }

    const [user] = await db.query(
        `INSERT INTO users (name, email, password_hash, contact, role)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (email) DO NOTHING
         RETURNING user_id AS id, name, email, role, contact`,
        [cleanName, cleanEmail, await bcrypt.hash(password, 10), String(contact ?? '').trim() || null, role]
    );
    if (!user) throw new HttpError(409, 'An account with this email already exists');
    return user;
};

module.exports = { createUser };
