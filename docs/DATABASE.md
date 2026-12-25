# Database design

The full definition is in [`db/schema.sql`](../db/schema.sql). Signed in as a librarian, the **Database** page shows the same design read live from PostgreSQL.

## Why PostgreSQL and not MongoDB

Library data is made of relationships: a loan needs a real copy, a copy needs a real book, a book needs a publisher. A relational database enforces those rules itself.

| Need | PostgreSQL | MongoDB |
|---|---|---|
| Foreign keys | Enforced on every write | Not available; `ref` in Mongoose is only a hint |
| Normalized tables and joins | The normal way to work | `$lookup`, but documents are meant to be embedded |
| Checks, triggers, views, stored functions | Built in | Validation rules and read-only views; no stored functions or in-database triggers |
| Issue a book and update stock together | One transaction | Possible, needs a replica set |

One database is enough. Running MongoDB beside it would store the same facts twice and let them disagree. MongoDB would suit data with no fixed shape, such as free-form reviews, which this project doesn't have.

## ER diagram

```mermaid
erDiagram
    publishers   ||--o{ books        : publishes
    categories   ||--o{ books        : groups
    books        ||--|{ book_authors : "written by"
    authors      ||--o{ book_authors : writes
    books        ||--o{ book_copies  : "has copies"
    book_copies  ||--o{ loans        : "lent as"
    users        ||--o{ loans        : borrows
    loans        ||--o| fines        : "may incur"

    users        { int user_id PK
                   varchar email UK
                   varchar role }
    publishers   { int publisher_id PK
                   varchar name UK }
    categories   { int category_id PK
                   varchar name UK }
    authors      { int author_id PK
                   varchar name UK }
    books        { int book_id PK
                   varchar isbn UK
                   int publisher_id FK
                   int category_id FK }
    book_authors { int book_id PK, FK
                   int author_id PK, FK
                   smallint author_order }
    book_copies  { int copy_id PK
                   int book_id FK
                   int copy_no }
    loans        { int loan_id PK
                   int copy_id FK
                   int member_id FK
                   date due_date }
    fines        { int loan_id PK, FK
                   numeric amount }
    audit_log    { bigint audit_id PK
                   text table_name
                   jsonb new_data }
```

## Normalization

The first version kept each book as one record:

`Book(ISBN, title, author, publication, genre, publicationDate, totalCopies, copiesAvailable)`

**First normal form: every value is atomic.** `author` held one text value even for books with four authors. Authors now have their own table, and `book_authors` links them, one row per author per book.

**Second normal form: no attribute depends on part of a key.** In `book_authors` the key is `(book_id, author_id)`. The only other column, `author_order`, depends on both. The author's name depends on `author_id` alone, so it stays in `authors`.

**Third normal form: no attribute depends on another non-key attribute.** Publisher and category details would depend on the publisher and the category, not on the book, so each has its own table. Renaming a category is one update instead of one per book.

**Derived values are not stored.** `copiesAvailable` was a counter that could disagree with the loans. It is now calculated in the view `v_book_catalog`. Overdue status is calculated in `v_loan_details` the same way.

`fines.amount` is stored on purpose: it records what was charged on the day, even if the daily rate changes later.

## DBMS features and where to find them

| Feature | Example in `schema.sql` |
|---|---|
| Primary key | Every table; composite in `book_authors` |
| Foreign key | 8 in total, such as `loans.member_id` to `users` |
| `ON DELETE RESTRICT` | A book with loan history can't be deleted |
| `ON DELETE CASCADE` | Deleting a book removes its author links and copies |
| Unique, check, not null | `users.email`, `users.role IN ('admin', 'member')` |
| Partial unique index | `uq_loans_open_copy`: a copy can't be on two open loans |
| Views | `v_book_catalog`, `v_loan_details` |
| Stored function | `issue_book()` picks and locks a free copy |
| Triggers | `loans_late_fine` charges $1 a day; `*_audit` record every change |
| Transactions | Adding or editing a book writes to up to 5 tables, all or nothing |
| Row locking | `FOR UPDATE SKIP LOCKED` when two librarians issue at once |

## Example queries

Overdue loans with contact details:

```sql
SELECT title, member_name, member_contact, days_overdue
  FROM v_loan_details
 WHERE status = 'overdue'
 ORDER BY days_overdue DESC;
```

Members who have borrowed more than the average member:

```sql
SELECT u.name, count(*) AS loans
  FROM users u JOIN loans l ON l.member_id = u.user_id
 GROUP BY u.user_id
HAVING count(*) > (SELECT avg(n) FROM (SELECT count(*) AS n FROM loans GROUP BY member_id) AS per_member);
```

Books ranked within their category:

```sql
SELECT category, title, count(*) AS loans,
       rank() OVER (PARTITION BY category ORDER BY count(*) DESC) AS place
  FROM v_loan_details
 GROUP BY category, title;
```

Books that have never been borrowed:

```sql
SELECT b.title
  FROM books b
 WHERE NOT EXISTS (SELECT 1 FROM book_copies bc JOIN loans l USING (copy_id)
                    WHERE bc.book_id = b.book_id);
```
