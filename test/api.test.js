// Runs the real API against a throwaway in-memory PostgreSQL.
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
if (!process.env.TEST_DATABASE_URL) process.env.PGLITE_DIR = 'memory://';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || '';
delete process.env.DATABASE_URL_UNPOOLED;

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const db = require('../config/db');
const app = require('../app');
const { seedDemo } = require('../db/seed');

let server, base, admin, member;

const call = async (method, path, { token, body } = {}) => {
    const res = await fetch(base + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
        body: body && JSON.stringify(body)
    });
    return { status: res.status, body: await res.json() };
};
const login = async (email) =>
    (await call('POST', '/auth/login', { body: { email, password: 'password123' } })).body.token;
const bookByTitle = async (title) => (await call('GET', `/books?keyword=${encodeURIComponent(title)}`)).body[0];
const day = (offset) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

const NEW_BOOK = {
    title: 'SQL Antipatterns', authors: 'Bill Karwin, Test Coauthor', publisher: 'Pragmatic Bookshelf',
    isbn: '978-1-93435-655-5', category: 'Databases', publishedOn: '2010-07-01', totalCopies: 2
};

before(async () => {
    await db.connect();
    await seedDemo();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}/api`;
    admin = await login('admin@example.com');
    member = await login('student@example.com');
});
after(async () => {
    server.close();
    await db.close();
});

test('schema can be applied again without error', async () => {
    const { readFileSync } = require('node:fs');
    const { join } = require('node:path');
    const conn = await db.connect();
    await conn.exec(readFileSync(join(__dirname, '../db/schema.sql'), 'utf8'));
    assert.equal(await seedDemo(), false);
});

test('public registration cannot create an admin', async () => {
    const res = await call('POST', '/auth/register', {
        body: { name: 'Eve', email: 'EVE@example.com', password: 'password123', role: 'admin' }
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.role, 'member');
    assert.equal(res.body.email, 'eve@example.com');
    const again = await call('POST', '/auth/register', { body: { name: 'Eve', email: 'eve@example.com', password: 'password123' } });
    assert.equal(again.status, 409);
});

test('sign-in and authorization failures', async () => {
    assert.equal((await call('POST', '/auth/login', { body: { email: 'admin@example.com', password: 'nope' } })).status, 401);
    assert.equal((await call('POST', '/auth/login', {})).status, 401);
    assert.equal((await call('GET', '/transactions')).status, 401);
    assert.equal((await call('GET', '/transactions', { token: member })).status, 403);
    assert.equal((await call('GET', '/users', { token: member })).status, 403);
    assert.equal((await call('POST', '/books', { token: member, body: NEW_BOOK })).status, 403);
    assert.equal((await call('GET', '/users/profile', { token: 'garbage' })).status, 401);
});

test('search, filter and bad ids', async () => {
    assert.equal((await call('GET', '/books?keyword=norvig')).body.length, 1);
    assert.equal((await call('GET', '/books?category=Physics')).body.length, 3);
    assert.equal((await call('GET', "/books?keyword=' OR 1=1 --")).body.length, 0);
    assert.equal((await call('GET', '/books?keyword=%25')).body.length, 0);
    for (const id of ['abc', '0', '99999999999']) assert.equal((await call('GET', `/books/${id}`)).status, 404);
});

test('book lifecycle: add, edit, resize, delete', async () => {
    const added = await call('POST', '/books', { token: admin, body: NEW_BOOK });
    assert.equal(added.status, 201);
    assert.equal(added.body.authors, 'Bill Karwin, Test Coauthor');
    assert.equal(added.body.publishedOn, '2010-07-01');
    assert.equal(added.body.availableCopies, 2);
    assert.equal((await call('POST', '/books', { token: admin, body: NEW_BOOK })).status, 409);
    assert.equal((await call('POST', '/books', { token: admin, body: { ...NEW_BOOK, isbn: '12' } })).status, 400);
    assert.equal((await call('POST', '/books', { token: admin, body: { ...NEW_BOOK, isbn: '9781934356999', publishedOn: 'soon' } })).status, 400);

    const path = `/books/${added.body.id}`;
    const edited = await call('PUT', path, { token: admin, body: { ...NEW_BOOK, authors: 'Bill Karwin', totalCopies: 5 } });
    assert.equal(edited.body.authors, 'Bill Karwin');
    assert.equal(edited.body.totalCopies, 5);
    assert.equal((await call('PUT', path, { token: admin, body: { ...NEW_BOOK, totalCopies: 1 } })).body.totalCopies, 1);
    assert.equal((await call('DELETE', path, { token: admin })).status, 200);
    assert.equal((await call('GET', path)).status, 404);
});

test('a failed edit rolls back completely', async () => {
    const book = await bookByTitle('Design Patterns'); // its only copy is on loan
    const res = await call('PUT', `/books/${book.id}`, { token: admin, body: { ...book, title: 'Changed', totalCopies: 0 } });
    assert.equal(res.status, 409);
    assert.equal((await call('GET', `/books/${book.id}`)).body.title, 'Design Patterns');
});

test('foreign key keeps a book that has loan history', async () => {
    const book = await bookByTitle('Clean Code');
    assert.equal((await call('DELETE', `/books/${book.id}`, { token: admin })).status, 409);
});

test('issue and return change availability', async () => {
    const book = await bookByTitle('Cosmos');
    const loan = await call('POST', '/transactions/borrow', { token: admin, body: { bookId: book.id, memberEmail: 'Student@example.com', dueDate: day(10) } });
    assert.equal(loan.status, 201);
    assert.equal((await bookByTitle('Cosmos')).availableCopies, book.availableCopies - 1);

    const back = await call('POST', `/transactions/return/${loan.body.id}`, { token: admin });
    assert.equal(back.body.status, 'returned');
    assert.equal(back.body.fineAmount, 0);
    assert.equal((await call('POST', `/transactions/return/${loan.body.id}`, { token: admin })).status, 409);
    assert.equal((await bookByTitle('Cosmos')).availableCopies, book.availableCopies);
});

test('issue is refused with no copies, unknown member or past date', async () => {
    const issue = (bookId, memberEmail, dueDate) =>
        call('POST', '/transactions/borrow', { token: admin, body: { bookId, memberEmail, dueDate } });
    const taken = await bookByTitle('Design Patterns');
    const free = await bookByTitle('Cosmos');
    assert.equal((await issue(taken.id, 'student@example.com')).status, 409);
    assert.equal((await issue(free.id, 'nobody@example.com')).status, 404);
    assert.equal((await issue(free.id, 'student@example.com', day(-3))).status, 400);
});

test('simultaneous requests never oversell copies', async () => {
    const book = await bookByTitle('Feynman');
    const results = await Promise.all(Array.from({ length: 6 }, () =>
        call('POST', '/transactions/borrow', { token: admin, body: { bookId: book.id, memberEmail: 'student@example.com' } })));
    assert.equal(results.filter((r) => r.status === 201).length, book.availableCopies);
    assert.equal(results.filter((r) => r.status === 409).length, 6 - book.availableCopies);
});

test('late return: the trigger charges $1 a day, once', async () => {
    const [late] = (await call('GET', '/reports/overdue', { token: admin })).body;
    assert.ok(late.daysOverdue > 0);
    const back = await call('POST', `/transactions/return/${late.id}`, { token: admin });
    assert.equal(back.body.fineAmount, late.daysOverdue);
    assert.ok((await call('POST', `/transactions/pay/${late.id}`, { token: admin })).body.finePaidAt);
    assert.equal((await call('POST', `/transactions/pay/${late.id}`, { token: admin })).status, 409);
});

test('the database itself rejects invalid rows', async () => {
    await assert.rejects(db.query("INSERT INTO users (name, email, password_hash, role) VALUES ('x', 'x@x.x', 'x', 'root')"), { code: '23514' });
    await assert.rejects(db.query('INSERT INTO loans (copy_id, member_id, due_date) VALUES (99999, 1, CURRENT_DATE)'), { code: '23503' });
    await assert.rejects(db.query(
        'INSERT INTO loans (copy_id, member_id, due_date) SELECT copy_id, member_id, due_date FROM loans WHERE returned_at IS NULL LIMIT 1'), { code: '23505' });
});

test('reports', async () => {
    const stats = (await call('GET', '/reports/inventory', { token: admin })).body;
    assert.equal(stats.titles, 16);
    assert.equal(stats.totalCopies - stats.availableCopies, stats.onLoan);
    assert.equal((await call('GET', '/reports/most-borrowed', { token: admin })).body[0].title, 'Database System Concepts');
    assert.ok((await call('GET', '/reports/my-stats', { token: member })).body.totalBorrowed > 0);
    const schema = (await call('GET', '/reports/schema', { token: admin })).body;
    assert.equal(schema.tables.length, 10);
    assert.equal(schema.constraints.filter((c) => c.type === 'f').length, 8);
    assert.equal(schema.tables.find((t) => t.name === 'books').rows, 16);
    assert.ok(schema.audit.length > 0);
});

test('deleting an open loan frees the copy', async () => {
    const before = await bookByTitle('Sapiens');
    const loan = (await call('GET', '/transactions', { token: admin })).body.find((l) => l.bookId === before.id && !l.returnedAt);
    assert.equal((await call('DELETE', `/transactions/${loan.id}`, { token: admin })).status, 200);
    assert.equal((await bookByTitle('Sapiens')).availableCopies, before.availableCopies + 1);
});
