const db = require('../config/db');
const { lookupId, setAuthors, addCopies, insertBook } = require('../db/books');
const { HttpError } = require('../middleware/errorMiddleware');

const COLUMNS = `book_id AS id, isbn, title, authors, publisher, category,
    published_on::text AS "publishedOn", total_copies AS "totalCopies",
    available_copies AS "availableCopies"`;

const findBook = async (id, query = db.query) => {
    const [book] = await query(`SELECT ${COLUMNS} FROM v_book_catalog WHERE book_id = $1`, [id]);
    if (!book) throw new HttpError(404, 'Book not found');
    return book;
};

/** Check and normalize a book form. */
const readBook = (body) => {
    const text = (value, label) => {
        const clean = String(value ?? '').trim();
        if (!clean) throw new HttpError(400, `Enter the ${label}`);
        return clean;
    };
    const authors = [...new Set(text(body?.authors, 'author').split(',').map((a) => a.trim()).filter(Boolean))];
    if (!authors.length) throw new HttpError(400, 'Enter the author');

    const isbn = text(body.isbn, 'ISBN').replace(/[\s-]/g, '').toUpperCase();
    const totalCopies = Number(body.totalCopies);
    if (!Number.isInteger(totalCopies) || totalCopies < 0 || totalCopies > 1000) {
        throw new HttpError(400, 'Copies must be a whole number from 0 to 1000');
    }
    return {
        title: text(body.title, 'title'),
        publisher: text(body.publisher, 'publisher'),
        category: text(body.category, 'category'),
        publishedOn: text(body.publishedOn, 'publication date'),
        authors, isbn, totalCopies
    };
};

const requireIsbn = (isbn) => {
    if (!/^(\d{13}|\d{9}[\dX])$/.test(isbn)) throw new HttpError(400, 'An ISBN has 10 or 13 digits');
};

// GET /api/books?keyword=&category=&available=true (public)
const getBooks = async (req, res) => {
    const { keyword = '', category = '', available } = req.query;
    res.json(await db.query(
        `SELECT ${COLUMNS} FROM v_book_catalog
          WHERE ($1::text = '' OR strpos(lower(concat_ws(' ', title, authors, isbn)), lower($1::text)) > 0)
            AND ($2::text = '' OR category = $2::text)
            AND (NOT $3::boolean OR available_copies > 0)
          ORDER BY title`,
        [String(keyword).trim(), String(category), available === 'true']
    ));
};

// GET /api/books/categories (public)
const getCategories = async (req, res) => {
    const rows = await db.query(
        'SELECT name FROM categories c WHERE EXISTS (SELECT 1 FROM books b WHERE b.category_id = c.category_id) ORDER BY name'
    );
    res.json(rows.map((r) => r.name));
};

// GET /api/books/:id (public)
const getBookById = async (req, res) => res.json(await findBook(req.id));

// POST /api/books (admin)
const addBook = async (req, res) => {
    const book = readBook(req.body);
    requireIsbn(book.isbn);
    if (book.totalCopies < 1) throw new HttpError(400, 'Add at least one copy');

    const [duplicate] = await db.query('SELECT 1 FROM books WHERE isbn = $1', [book.isbn]);
    if (duplicate) throw new HttpError(409, 'A book with this ISBN already exists');

    const id = await db.transaction((query) => insertBook(query, book));
    res.status(201).json(await findBook(id));
};

// PUT /api/books/:id (admin)
const updateBook = async (req, res) => {
    const next = readBook(req.body);

    await db.transaction(async (query) => {
        await query('SELECT 1 FROM books WHERE book_id = $1 FOR UPDATE', [req.id]);
        const current = await findBook(req.id, query);
        if (next.isbn !== current.isbn) requireIsbn(next.isbn);

        await query(
            `UPDATE books SET title = $2, isbn = $3, publisher_id = $4, category_id = $5, published_on = $6
              WHERE book_id = $1`,
            [req.id, next.title, next.isbn,
                await lookupId(query, 'publishers', next.publisher),
                await lookupId(query, 'categories', next.category),
                next.publishedOn]
        );
        await setAuthors(query, req.id, next.authors);

        const change = next.totalCopies - current.totalCopies;
        if (change > 0) await addCopies(query, req.id, change);
        if (change < 0) {
            // Copies out on loan cannot be withdrawn, and withdrawn ones keep their history.
            const withdrawn = await query(
                `UPDATE book_copies SET withdrawn = TRUE WHERE copy_id IN (
                    SELECT copy_id FROM book_copies bc
                     WHERE book_id = $1 AND NOT withdrawn
                       AND NOT EXISTS (SELECT 1 FROM loans l WHERE l.copy_id = bc.copy_id AND l.returned_at IS NULL)
                     ORDER BY copy_no DESC LIMIT $2 FOR UPDATE)
                 RETURNING copy_id`,
                [req.id, -change]
            );
            if (withdrawn.length < -change) {
                throw new HttpError(409, 'Some of those copies are still on loan');
            }
        }
    });
    res.json(await findBook(req.id));
};

// DELETE /api/books/:id (admin)
const deleteBook = async (req, res) => {
    const book = await findBook(req.id);
    try {
        await db.query('DELETE FROM books WHERE book_id = $1', [req.id]);
    } catch (err) {
        // loans.copy_id is ON DELETE RESTRICT: borrowing history is never lost by accident.
        if (err.code === '23503' || err.code === '23001') {
            throw new HttpError(409, `“${book.title}” has loan records, so it can’t be deleted. Set its copies to 0 to retire it.`);
        }
        throw err;
    }
    res.json({ message: 'Book deleted' });
};

module.exports = { getBooks, getCategories, getBookById, addBook, updateBook, deleteBook };
