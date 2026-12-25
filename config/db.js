const fs = require('fs');
const path = require('path');

// Two ways to run the same PostgreSQL schema:
//   DATABASE_URL set   -> a real PostgreSQL server (Neon, Supabase, local install…)
//   DATABASE_URL unset -> PGlite, PostgreSQL embedded in this process, stored in ./data
const DATA_DIR = process.env.PGLITE_DIR || path.join(__dirname, '..', 'data', 'pglite');
const SCHEMA = path.join(__dirname, '..', 'db', 'schema.sql');

let db;

// pg already treats sslmode=require as verify-full, but plans to weaken it. Pin the strict meaning.
const strictTls = (url) => url.replace(/([?&]sslmode=)require\b/, '$1verify-full');

const openServer = () => {
    const { Client, Pool } = require('pg');
    const pool = new Pool({
        connectionString: strictTls(process.env.DATABASE_URL),
        connectionTimeoutMillis: 15000 // a sleeping Neon database needs a moment to wake
    });
    pool.on('error', (err) => console.error('PostgreSQL connection lost:', err.message));
    return {
        embedded: false,
        query: async (text, params) => (await pool.query(text, params)).rows,
        // Schema changes use the direct connection when there is one: Neon's pooled
        // DATABASE_URL goes through PgBouncer, which is not meant for migrations.
        exec: async (sql) => {
            const client = new Client({
                connectionString: strictTls(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL),
                connectionTimeoutMillis: 15000
            });
            await client.connect();
            try {
                await client.query(sql);
            } finally {
                await client.end();
            }
        },
        transaction: async (work) => {
            const client = await pool.connect();
            try {
                await client.query('BEGIN');
                const result = await work(async (text, params) => (await client.query(text, params)).rows);
                await client.query('COMMIT');
                return result;
            } catch (err) {
                await client.query('ROLLBACK');
                throw err;
            } finally {
                client.release();
            }
        },
        close: () => pool.end()
    };
};

const openEmbedded = async () => {
    const { PGlite } = require('@electric-sql/pglite');
    if (!DATA_DIR.startsWith('memory://')) fs.mkdirSync(DATA_DIR, { recursive: true });
    const lite = await PGlite.create(DATA_DIR);
    return {
        embedded: true,
        query: async (text, params) => (await lite.query(text, params)).rows,
        exec: (sql) => lite.exec(sql),
        transaction: (work) =>
            lite.transaction((tx) => work(async (text, params) => (await tx.query(text, params)).rows)),
        close: () => lite.close()
    };
};

/** Open the database and bring the schema up to date. */
const connect = async () => {
    if (db) return db;
    if (!process.env.DATABASE_URL && process.env.NODE_ENV === 'production') {
        throw new Error('DATABASE_URL must be set in production');
    }
    db = process.env.DATABASE_URL ? openServer() : await openEmbedded();
    await db.exec(fs.readFileSync(SCHEMA, 'utf8'));
    return db;
};

module.exports = {
    connect,
    /** Run one parameterised statement and get its rows. */
    query: (text, params) => db.query(text, params),
    /** Run work(query) atomically: commits if it resolves, rolls back if it throws. */
    transaction: (work) => db.transaction(work),
    close: async () => {
        if (db) await db.close();
        db = undefined;
    }
};
