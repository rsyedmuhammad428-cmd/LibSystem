const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { createUser } = require('../db/users');
const { HttpError } = require('../middleware/errorMiddleware');

const session = ({ id, name, email, role }) => ({
    id, name, email, role,
    token: jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' })
});

// Compared against when the email is unknown, so both failures take equally long.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10);

// POST /api/auth/register (public). Always creates a member: a role in the body is ignored.
const registerUser = async (req, res) => {
    const { name, email, password, contact } = req.body ?? {};
    res.status(201).json(session(await createUser({ name, email, password, contact })));
};

// POST /api/auth/login (public)
const loginUser = async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    const [user] = await db.query(
        'SELECT user_id AS id, name, email, role, password_hash FROM users WHERE email = $1', [email]
    );
    const matches = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
    if (!user || !matches) throw new HttpError(401, 'That email and password do not match');
    res.json(session(user));
};

module.exports = { registerUser, loginUser };
