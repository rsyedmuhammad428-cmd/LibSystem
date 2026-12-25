const db = require('../config/db');
const { LOAN_COLUMNS } = require('../db/loans');
const { createUser } = require('../db/users');
const { HttpError } = require('../middleware/errorMiddleware');

const loansOf = (memberId) => db.query(
    `SELECT ${LOAN_COLUMNS} FROM v_loan_details WHERE member_id = $1
      ORDER BY returned_at IS NOT NULL, due_date, loan_id DESC`, [memberId]
);

// GET /api/users/profile (signed in)
const getUserProfile = (req, res) => res.json(req.user);

// GET /api/users/profile/books (signed in)
const getMyLoans = async (req, res) => res.json(await loansOf(req.user.id));

// GET /api/users (admin)
const getUsers = async (req, res) => {
    res.json(await db.query(
        `SELECT u.user_id AS id, u.name, u.email, u.role, u.contact, u.created_at AS "createdAt",
                count(l.loan_id)::int AS "totalLoans",
                count(l.loan_id) FILTER (WHERE l.returned_at IS NULL)::int AS "openLoans",
                COALESCE(sum(f.amount) FILTER (WHERE f.paid_at IS NULL), 0)::float8 AS "unpaidFines"
           FROM users u
           LEFT JOIN loans l ON l.member_id = u.user_id
           LEFT JOIN fines f ON f.loan_id = l.loan_id
          GROUP BY u.user_id
          ORDER BY u.name`
    ));
};

// POST /api/users (admin): add a member
const addMember = async (req, res) => {
    const { name, email, password, contact } = req.body ?? {};
    res.status(201).json(await createUser({ name, email, password, contact }));
};

// GET /api/users/:id (admin)
const getUserById = async (req, res) => {
    const [user] = await db.query(
        'SELECT user_id AS id, name, email, role, contact FROM users WHERE user_id = $1', [req.id]
    );
    if (!user) throw new HttpError(404, 'User not found');
    res.json({ ...user, loans: await loansOf(req.id) });
};

module.exports = { getUserProfile, getMyLoans, getUsers, addMember, getUserById };
