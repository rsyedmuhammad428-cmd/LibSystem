const db = require('../config/db');
const { LOAN_COLUMNS } = require('../db/loans');

// GET /api/reports/my-stats (signed in)
const getMyStats = async (req, res) => {
    const [stats] = await db.query(
        `SELECT count(*)::int AS "totalBorrowed",
                count(*) FILTER (WHERE returned_at IS NULL)::int AS "currentLoans",
                count(*) FILTER (WHERE status = 'overdue')::int AS "overdue",
                mode() WITHIN GROUP (ORDER BY category) AS "favouriteCategory",
                COALESCE(sum(fine_amount) FILTER (WHERE fine_paid_at IS NULL), 0)::float8 AS "unpaidFines"
           FROM v_loan_details WHERE member_id = $1`, [req.user.id]
    );
    res.json(stats);
};

// GET /api/reports/most-borrowed (admin)
const getMostBorrowedBooks = async (req, res) => {
    res.json(await db.query(
        `SELECT book_id AS id, title, count(*)::int AS loans
           FROM v_loan_details GROUP BY book_id, title
          ORDER BY loans DESC, title LIMIT 6`
    ));
};

// GET /api/reports/overdue (admin)
const getOverdueBooks = async (req, res) => {
    res.json(await db.query(
        `SELECT ${LOAN_COLUMNS} FROM v_loan_details WHERE status = 'overdue' ORDER BY due_date`
    ));
};

// GET /api/reports/inventory (admin)
const getInventoryStats = async (req, res) => {
    const [stats] = await db.query(
        `SELECT count(*)::int AS titles,
                COALESCE(sum(total_copies), 0)::int AS "totalCopies",
                COALESCE(sum(available_copies), 0)::int AS "availableCopies",
                (SELECT count(*)::int FROM loans WHERE returned_at IS NULL) AS "onLoan",
                (SELECT count(*)::int FROM users WHERE role = 'member') AS members,
                (SELECT COALESCE(sum(amount), 0)::float8 FROM fines WHERE paid_at IS NULL) AS "unpaidFines"
           FROM v_book_catalog`
    );
    res.json(stats);
};

// GET /api/reports/schema (admin): the live schema, read from PostgreSQL's own catalog
const getSchema = async (req, res) => {
    const [tables, constraints, objects, audit, [{ version }]] = await Promise.all([
        db.query(
            `SELECT c.relname AS name,
                    (xpath('/row/n/text()', query_to_xml(format('SELECT count(*) AS n FROM %I', c.relname), false, true, '')))[1]::text::int AS rows,
                    (SELECT json_agg(json_build_object(
                                'name', a.attname,
                                'type', format_type(a.atttypid, a.atttypmod),
                                'required', a.attnotnull) ORDER BY a.attnum)
                       FROM pg_attribute a
                      WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped) AS columns
               FROM pg_class c
              WHERE c.relkind = 'r' AND c.relnamespace = 'public'::regnamespace
              ORDER BY c.relname`),
        db.query(
            `SELECT con.conrelid::regclass::text AS "table", con.contype::text AS type,
                    pg_get_constraintdef(con.oid) AS definition,
                    con.confrelid::regclass::text AS "references",
                    (SELECT json_agg(a.attname) FROM pg_attribute a
                      WHERE a.attrelid = con.conrelid AND a.attnum = ANY (con.conkey)) AS columns
               FROM pg_constraint con
              WHERE con.connamespace = 'public'::regnamespace AND con.contype IN ('p', 'f', 'u', 'c')
              ORDER BY 1, 2`),
        db.query(
            `SELECT 'view' AS kind, viewname AS name, NULL AS detail FROM pg_views WHERE schemaname = 'public'
             UNION ALL
             SELECT 'trigger', tgname, tgrelid::regclass::text FROM pg_trigger WHERE NOT tgisinternal
             UNION ALL
             SELECT 'function', proname, NULL FROM pg_proc
              WHERE pronamespace = 'public'::regnamespace AND proname NOT LIKE 'trg\\_%'
             UNION ALL
             SELECT 'index', indexname, tablename FROM pg_indexes
              WHERE schemaname = 'public' AND (indexname LIKE 'ix\\_%' OR indexname LIKE 'uq\\_%')
             ORDER BY 1, 2`),
        db.query(
            `SELECT audit_id::int AS id, table_name AS "table", operation, changed_at AS "changedAt",
                    COALESCE(new_data, old_data) AS data
               FROM audit_log ORDER BY audit_id DESC LIMIT 8`),
        db.query('SELECT split_part(version(), \' \', 2) AS version')
    ]);
    res.json({ version, tables, constraints, objects, audit });
};

module.exports = { getMyStats, getMostBorrowedBooks, getOverdueBooks, getInventoryStats, getSchema };
