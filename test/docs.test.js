// The example queries in docs/DATABASE.md must keep working.
process.env.PGLITE_DIR = 'memory://';
process.env.DATABASE_URL = '';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const db = require('../config/db');
const { seedDemo } = require('../db/seed');

test('documented queries run and return rows', async () => {
    await db.connect();
    await seedDemo();
    const queries = [...readFileSync(join(__dirname, '../docs/DATABASE.md'), 'utf8').matchAll(/```sql\r?\n([\s\S]*?)```/g)];
    assert.equal(queries.length, 4);
    for (const [, sql] of queries) assert.ok((await db.query(sql)).length > 0, sql);
    await db.close();
});
