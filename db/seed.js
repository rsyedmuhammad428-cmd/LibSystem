const db = require('../config/db');
const { insertBook } = require('./books');
const { createUser } = require('./users');

// title, authors, publisher, isbn, category, published, copies
const BOOKS = [
    ['Introduction to Algorithms', ['Thomas H. Cormen', 'Charles E. Leiserson', 'Ronald L. Rivest', 'Clifford Stein'], 'MIT Press', '9780262033848', 'Computer Science', '2009-07-31', 5],
    ['Clean Code', ['Robert C. Martin'], 'Prentice Hall', '9780132350884', 'Software Engineering', '2008-08-01', 3],
    ['A Brief History of Time', ['Stephen Hawking'], 'Bantam Books', '9780553380163', 'Physics', '1998-09-01', 4],
    ['The Feynman Lectures on Physics', ['Richard Feynman', 'Robert B. Leighton', 'Matthew Sands'], 'Basic Books', '9780465021828', 'Physics', '2010-01-01', 2],
    ['Calculus', ['James Stewart'], 'Cengage Learning', '9781285740621', 'Mathematics', '2015-01-01', 6],
    ['Linear Algebra Done Right', ['Sheldon Axler'], 'Springer', '9783319110790', 'Mathematics', '2014-11-06', 4],
    ['Artificial Intelligence: A Modern Approach', ['Stuart Russell', 'Peter Norvig'], 'Pearson', '9780134610993', 'AI', '2020-04-28', 5],
    ['Deep Learning', ['Ian Goodfellow', 'Yoshua Bengio', 'Aaron Courville'], 'MIT Press', '9780262035613', 'AI', '2016-11-18', 3],
    ['Database System Concepts', ['Abraham Silberschatz', 'Henry F. Korth', 'S. Sudarshan'], 'McGraw-Hill', '9780078022159', 'Databases', '2019-02-19', 4],
    ['Fundamentals of Database Systems', ['Ramez Elmasri', 'Shamkant B. Navathe'], 'Pearson', '9780133970777', 'Databases', '2015-06-08', 3],
    ['The Pragmatic Programmer', ['David Thomas', 'Andrew Hunt'], 'Addison-Wesley', '9780135957059', 'Software Engineering', '2019-09-13', 2],
    ['Design Patterns', ['Erich Gamma', 'Richard Helm', 'Ralph Johnson', 'John Vlissides'], 'Addison-Wesley', '9780201633610', 'Software Engineering', '1994-10-31', 1],
    ['Cosmos', ['Carl Sagan'], 'Ballantine Books', '9780345539434', 'Physics', '2013-12-10', 3],
    ['Pride and Prejudice', ['Jane Austen'], 'Penguin Classics', '9780141439518', 'Literature', '2002-12-31', 4],
    ['1984', ['George Orwell'], 'Signet Classics', '9780451524935', 'Literature', '1961-01-01', 5],
    ['Sapiens', ['Yuval Noah Harari'], 'Harper', '9780062316097', 'History', '2015-02-10', 3]
];

// isbn, member, issued N days ago, lent for N days, returned N days ago (null = still out)
const LOANS = [
    ['9780078022159', 0, 60, 14, 48], ['9780132350884', 0, 45, 14, 26], ['9780078022159', 1, 40, 14, 30],
    ['9780451524935', 2, 38, 14, 25], ['9780078022159', 2, 30, 14, 18], ['9780132350884', 1, 28, 14, 16],
    ['9780262033848', 0, 26, 14, 14], ['9780345539434', 1, 24, 14, 11], ['9780132350884', 2, 12, 14, 3],
    ['9780201633610', 0, 20, 14, null], ['9780262035613', 1, 17, 14, null], ['9780078022159', 0, 5, 14, null],
    ['9780062316097', 2, 4, 14, null], ['9780262033848', 2, 2, 14, null]
];

/** Fill an empty database with demo data. Does nothing if it already has users or books. */
const seedDemo = async () => {
    const [{ used }] = await db.query(
        'SELECT EXISTS (SELECT 1 FROM users) OR EXISTS (SELECT 1 FROM books) AS used'
    );
    if (used) return false;

    await createUser({ name: 'Admin User', email: 'admin@example.com', password: 'password123', role: 'admin' });
    const members = [];
    for (const [name, email] of [
        ['Student One', 'student@example.com'],
        ['Student Two', 'student2@example.com'],
        ['Student Three', 'student3@example.com']
    ]) members.push(await createUser({ name, email, password: 'password123' }));

    await db.transaction(async (query) => {
        for (const [title, authors, publisher, isbn, category, publishedOn, totalCopies] of BOOKS) {
            await insertBook(query, { title, authors, publisher, isbn, category, publishedOn, totalCopies });
        }
        for (const [isbn, member, issuedAgo, days, returnedAgo] of LOANS) {
            const [{ id }] = await query(
                `INSERT INTO loans (copy_id, member_id, issued_at, due_date)
                 SELECT bc.copy_id, $2::int, now() - make_interval(days => $3::int), CURRENT_DATE - $3::int + $4::int
                   FROM book_copies bc JOIN books b USING (book_id)
                  WHERE b.isbn = $1 AND NOT EXISTS
                        (SELECT 1 FROM loans l WHERE l.copy_id = bc.copy_id AND l.returned_at IS NULL)
                  ORDER BY bc.copy_no LIMIT 1
                 RETURNING loan_id AS id`,
                [isbn, members[member].id, issuedAgo, days]
            );
            if (returnedAgo !== null) {
                await query('UPDATE loans SET returned_at = now() - make_interval(days => $2::int) WHERE loan_id = $1',
                    [id, returnedAgo]);
            }
        }
    });
    return true;
};

module.exports = { seedDemo };
