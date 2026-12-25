const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { HttpError } = require('./errorMiddleware');

const protect = async (req, res, next) => {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Please sign in');

    let id;
    try {
        ({ id } = jwt.verify(token, process.env.JWT_SECRET));
    } catch {
        throw new HttpError(401, 'Your session has expired. Please sign in again');
    }

    // Tokens issued before the move to PostgreSQL carry a MongoDB id.
    const [user] = Number.isInteger(id)
        ? await db.query('SELECT user_id AS id, name, email, role, contact FROM users WHERE user_id = $1', [id])
        : [];
    if (!user) throw new HttpError(401, 'Your session has expired. Please sign in again');

    req.user = user;
    next();
};

const admin = (req, res, next) => {
    if (req.user?.role !== 'admin') throw new HttpError(403, 'Only librarians can do that');
    next();
};

module.exports = { protect, admin };
