const db = require('../config/db');
const { LOAN_COLUMNS } = require('../db/loans');
const { HttpError } = require('../middleware/errorMiddleware');

const findLoan = async (id) => {
    const [loan] = await db.query(`SELECT ${LOAN_COLUMNS} FROM v_loan_details WHERE loan_id = $1`, [id]);
    if (!loan) throw new HttpError(404, 'Loan not found');
    return loan;
};

// GET /api/transactions (admin)
const getLoans = async (req, res) => {
    res.json(await db.query(
        `SELECT ${LOAN_COLUMNS} FROM v_loan_details ORDER BY returned_at IS NOT NULL, due_date, loan_id DESC`
    ));
};

// POST /api/transactions/borrow (admin). Body: { bookId, memberEmail, dueDate? }
const borrowBook = async (req, res) => {
    const { bookId, memberEmail, dueDate } = req.body ?? {};
    if (!Number.isInteger(bookId)) throw new HttpError(400, 'Choose a book');

    const [member] = await db.query(
        'SELECT user_id AS id FROM users WHERE email = $1', [String(memberEmail ?? '').trim().toLowerCase()]
    );
    if (!member) throw new HttpError(404, 'No member has that email. Add them on the Members page first');

    const [{ id }] = await db.query(
        'SELECT issue_book($1, $2, COALESCE($3::date, CURRENT_DATE + 7)) AS id',
        [bookId, member.id, dueDate || null]
    );
    res.status(201).json(await findLoan(id));
};

// POST /api/transactions/return/:id (admin). A trigger adds the fine if it is late.
const returnBook = async (req, res) => {
    const [returned] = await db.query(
        'UPDATE loans SET returned_at = now() WHERE loan_id = $1 AND returned_at IS NULL RETURNING loan_id', [req.id]
    );
    const loan = await findLoan(req.id);
    if (!returned) throw new HttpError(409, 'This book was already returned');
    res.json(loan);
};

// POST /api/transactions/pay/:id (admin)
const payFine = async (req, res) => {
    const [paid] = await db.query(
        'UPDATE fines SET paid_at = now() WHERE loan_id = $1 AND paid_at IS NULL RETURNING loan_id', [req.id]
    );
    if (!paid) throw new HttpError(409, 'There is no unpaid fine on this loan');
    res.json(await findLoan(req.id));
};

// DELETE /api/transactions/:id (admin). An open loan's copy becomes available again.
const deleteLoan = async (req, res) => {
    const [gone] = await db.query('DELETE FROM loans WHERE loan_id = $1 RETURNING loan_id', [req.id]);
    if (!gone) throw new HttpError(404, 'Loan not found');
    res.json({ message: 'Loan record deleted' });
};

module.exports = { getLoans, borrowBook, returnBook, payFine, deleteLoan };
