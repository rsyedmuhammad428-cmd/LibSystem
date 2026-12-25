const LOAN_COLUMNS = `loan_id AS id, book_id AS "bookId", title, isbn, category, copy_no AS "copyNo",
    member_id AS "memberId", member_name AS "memberName", member_email AS "memberEmail",
    issued_at AS "issuedAt", due_date::text AS "dueDate", returned_at AS "returnedAt",
    status, days_overdue AS "daysOverdue", fine_amount::float8 AS "fineAmount",
    fine_paid_at AS "finePaidAt"`;

module.exports = { LOAN_COLUMNS };
