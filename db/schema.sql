-- Library Management System: PostgreSQL schema (normalized to 3NF).
-- Safe to run repeatedly. See docs/DATABASE.md for the design rationale.

-- ───────────── Tables ─────────────

CREATE TABLE IF NOT EXISTS users (
    user_id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name          VARCHAR(120) NOT NULL CHECK (btrim(name) <> ''),
    email         VARCHAR(254) NOT NULL UNIQUE CHECK (email = lower(email)),
    password_hash VARCHAR(100) NOT NULL,
    role          VARCHAR(10)  NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
    contact       VARCHAR(40),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS publishers (
    publisher_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name         VARCHAR(160) NOT NULL UNIQUE CHECK (btrim(name) <> '')
);

CREATE TABLE IF NOT EXISTS categories (
    category_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(80) NOT NULL UNIQUE CHECK (btrim(name) <> '')
);

CREATE TABLE IF NOT EXISTS authors (
    author_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name      VARCHAR(160) NOT NULL UNIQUE CHECK (btrim(name) <> '')
);

CREATE TABLE IF NOT EXISTS books (
    book_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    isbn         VARCHAR(20)  NOT NULL UNIQUE CHECK (btrim(isbn) <> ''),
    title        VARCHAR(300) NOT NULL CHECK (btrim(title) <> ''),
    publisher_id INTEGER NOT NULL REFERENCES publishers (publisher_id) ON DELETE RESTRICT,
    category_id  INTEGER NOT NULL REFERENCES categories (category_id)  ON DELETE RESTRICT,
    published_on DATE    NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Junction table: books and authors are many-to-many. Composite primary key.
CREATE TABLE IF NOT EXISTS book_authors (
    book_id      INTEGER  NOT NULL REFERENCES books (book_id)     ON DELETE CASCADE,
    author_id    INTEGER  NOT NULL REFERENCES authors (author_id) ON DELETE RESTRICT,
    author_order SMALLINT NOT NULL CHECK (author_order > 0),
    PRIMARY KEY (book_id, author_id),
    UNIQUE (book_id, author_order)
);

-- One row per physical copy, so a loan points at a real object on a shelf.
CREATE TABLE IF NOT EXISTS book_copies (
    copy_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    book_id   INTEGER NOT NULL REFERENCES books (book_id) ON DELETE CASCADE,
    copy_no   INTEGER NOT NULL CHECK (copy_no > 0),
    withdrawn BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (book_id, copy_no)
);

CREATE TABLE IF NOT EXISTS loans (
    loan_id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    copy_id     INTEGER NOT NULL REFERENCES book_copies (copy_id) ON DELETE RESTRICT,
    member_id   INTEGER NOT NULL REFERENCES users (user_id)       ON DELETE RESTRICT,
    issued_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    due_date    DATE        NOT NULL,
    returned_at TIMESTAMPTZ,
    CHECK (returned_at IS NULL OR returned_at >= issued_at)
);

-- One loan has at most one fine: loan_id is both the primary and a foreign key.
CREATE TABLE IF NOT EXISTS fines (
    loan_id    INTEGER PRIMARY KEY REFERENCES loans (loan_id) ON DELETE CASCADE,
    amount     NUMERIC(8, 2) NOT NULL CHECK (amount > 0),
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
    paid_at    TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS audit_log (
    audit_id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    table_name TEXT        NOT NULL,
    operation  VARCHAR(6)  NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE')),
    old_data   JSONB,
    new_data   JSONB,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ───────────── Indexes ─────────────

-- Partial unique index: the engine itself guarantees that a copy
-- can never be on two open loans at once.
CREATE UNIQUE INDEX IF NOT EXISTS uq_loans_open_copy ON loans (copy_id) WHERE returned_at IS NULL;
CREATE INDEX IF NOT EXISTS ix_loans_member        ON loans (member_id);
CREATE INDEX IF NOT EXISTS ix_loans_copy          ON loans (copy_id);
CREATE INDEX IF NOT EXISTS ix_loans_due_open      ON loans (due_date) WHERE returned_at IS NULL;
CREATE INDEX IF NOT EXISTS ix_books_category      ON books (category_id);
CREATE INDEX IF NOT EXISTS ix_books_publisher     ON books (publisher_id);
CREATE INDEX IF NOT EXISTS ix_book_authors_author ON book_authors (author_id);

-- ───────────── Views ─────────────

-- Availability is derived here, never stored, so it cannot drift out of sync.
CREATE OR REPLACE VIEW v_book_catalog AS
SELECT b.book_id,
       b.isbn,
       b.title,
       (SELECT string_agg(a.name, ', ' ORDER BY ba.author_order)
          FROM book_authors ba JOIN authors a USING (author_id)
         WHERE ba.book_id = b.book_id)  AS authors,
       p.name                           AS publisher,
       c.name                           AS category,
       b.published_on,
       (SELECT count(*)::int FROM book_copies bc
         WHERE bc.book_id = b.book_id AND NOT bc.withdrawn) AS total_copies,
       (SELECT count(*)::int FROM book_copies bc
         WHERE bc.book_id = b.book_id AND NOT bc.withdrawn
           AND NOT EXISTS (SELECT 1 FROM loans l
                            WHERE l.copy_id = bc.copy_id AND l.returned_at IS NULL)) AS available_copies
  FROM books b
  JOIN publishers p USING (publisher_id)
  JOIN categories c USING (category_id);

CREATE OR REPLACE VIEW v_loan_details AS
SELECT l.loan_id,
       b.book_id,
       b.title,
       b.isbn,
       c.name AS category,
       bc.copy_no,
       u.user_id AS member_id,
       u.name    AS member_name,
       u.email   AS member_email,
       u.contact AS member_contact,
       l.issued_at,
       l.due_date,
       l.returned_at,
       CASE WHEN l.returned_at IS NOT NULL   THEN 'returned'
            WHEN l.due_date < CURRENT_DATE   THEN 'overdue'
            ELSE 'issued' END AS status,
       CASE WHEN l.returned_at IS NULL
            THEN GREATEST(CURRENT_DATE - l.due_date, 0) ELSE 0 END AS days_overdue,
       COALESCE(f.amount, 0) AS fine_amount,
       f.paid_at             AS fine_paid_at
  FROM loans l
  JOIN book_copies bc USING (copy_id)
  JOIN books b        USING (book_id)
  JOIN categories c   USING (category_id)
  JOIN users u        ON u.user_id = l.member_id
  LEFT JOIN fines f   USING (loan_id);

-- ───────────── Stored functions ─────────────

-- Issue any free copy of a book. The row lock stops two librarians
-- from being handed the same copy at the same moment.
CREATE OR REPLACE FUNCTION issue_book(p_book_id INTEGER, p_member_id INTEGER, p_due_date DATE)
RETURNS INTEGER LANGUAGE plpgsql AS $$
DECLARE
    v_copy_id INTEGER;
    v_loan_id INTEGER;
BEGIN
    IF p_due_date < CURRENT_DATE THEN
        RAISE EXCEPTION 'The due date cannot be in the past' USING ERRCODE = 'LB400';
    END IF;

    SELECT bc.copy_id INTO v_copy_id
      FROM book_copies bc
     WHERE bc.book_id = p_book_id
       AND NOT bc.withdrawn
       AND NOT EXISTS (SELECT 1 FROM loans l WHERE l.copy_id = bc.copy_id AND l.returned_at IS NULL)
     ORDER BY bc.copy_no
     LIMIT 1
       FOR UPDATE OF bc SKIP LOCKED;

    IF v_copy_id IS NULL THEN
        RAISE EXCEPTION 'No copy of this book is available' USING ERRCODE = 'LB409';
    END IF;

    INSERT INTO loans (copy_id, member_id, due_date)
    VALUES (v_copy_id, p_member_id, p_due_date)
    RETURNING loan_id INTO v_loan_id;

    RETURN v_loan_id;
END $$;

-- ───────────── Triggers ─────────────

-- Late return: record a fine of $1 per day overdue.
CREATE OR REPLACE FUNCTION trg_charge_late_fine() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_days INTEGER := NEW.returned_at::date - NEW.due_date;
BEGIN
    IF v_days > 0 THEN
        INSERT INTO fines (loan_id, amount) VALUES (NEW.loan_id, v_days * 1.00)
        ON CONFLICT (loan_id) DO NOTHING;
    END IF;
    RETURN NULL;
END $$;

CREATE OR REPLACE TRIGGER loans_late_fine
AFTER UPDATE OF returned_at ON loans
FOR EACH ROW WHEN (OLD.returned_at IS NULL AND NEW.returned_at IS NOT NULL)
EXECUTE FUNCTION trg_charge_late_fine();

CREATE OR REPLACE FUNCTION trg_audit() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO audit_log (table_name, operation, old_data, new_data)
    VALUES (TG_TABLE_NAME, TG_OP,
            CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END,
            CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END);
    RETURN NULL;
END $$;

CREATE OR REPLACE TRIGGER books_audit AFTER INSERT OR UPDATE OR DELETE ON books
FOR EACH ROW EXECUTE FUNCTION trg_audit();
CREATE OR REPLACE TRIGGER loans_audit AFTER INSERT OR UPDATE OR DELETE ON loans
FOR EACH ROW EXECUTE FUNCTION trg_audit();
CREATE OR REPLACE TRIGGER fines_audit AFTER INSERT OR UPDATE OR DELETE ON fines
FOR EACH ROW EXECUTE FUNCTION trg_audit();
