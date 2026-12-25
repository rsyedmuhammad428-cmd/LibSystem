// Writes that touch several normalized tables. Each takes the transaction's
// `query` function so the whole change commits or rolls back together.

// Table and column names come from this map only, never from user input.
const LOOKUPS = { publishers: 'publisher_id', categories: 'category_id', authors: 'author_id' };

/** Id of the row with this name, creating it if needed. */
const lookupId = async (query, table, name) => {
    const [row] = await query(
        `INSERT INTO ${table} (name) VALUES ($1)
         ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
         RETURNING ${LOOKUPS[table]} AS id`,
        [name]
    );
    return row.id;
};

const setAuthors = async (query, bookId, authors) => {
    await query('DELETE FROM book_authors WHERE book_id = $1', [bookId]);
    for (const [i, name] of authors.entries()) {
        const authorId = await lookupId(query, 'authors', name);
        await query('INSERT INTO book_authors (book_id, author_id, author_order) VALUES ($1, $2, $3)',
            [bookId, authorId, i + 1]);
    }
};

const addCopies = (query, bookId, count) => query(
    `INSERT INTO book_copies (book_id, copy_no)
     SELECT $1::int, n + COALESCE((SELECT max(copy_no) FROM book_copies WHERE book_id = $1::int), 0)
       FROM generate_series(1, $2::int) AS n`,
    [bookId, count]
);

const insertBook = async (query, { title, isbn, publisher, category, publishedOn, authors, totalCopies }) => {
    const publisherId = await lookupId(query, 'publishers', publisher);
    const categoryId = await lookupId(query, 'categories', category);
    const [{ id }] = await query(
        `INSERT INTO books (title, isbn, publisher_id, category_id, published_on)
         VALUES ($1, $2, $3, $4, $5) RETURNING book_id AS id`,
        [title, isbn, publisherId, categoryId, publishedOn]
    );
    await setAuthors(query, id, authors);
    await addCopies(query, id, totalCopies);
    return id;
};

module.exports = { lookupId, setAuthors, addCopies, insertBook };
