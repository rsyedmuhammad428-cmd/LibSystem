import { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { KeyRound, Link2 } from 'lucide-react';
import useFetch from '../lib/useFetch';
import { formatMoney, plural } from '../lib/format';

// Where each table sits in the diagram. Anything not listed joins the last column.
const COLUMNS = [
    ['publishers', 'categories', 'authors'],
    ['books', 'book_authors'],
    ['book_copies', 'fines'],
    ['loans', 'users', 'audit_log']
];
const KINDS = [['view', 'Views'], ['function', 'Stored functions'], ['trigger', 'Triggers'], ['index', 'Indexes']];
const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const describe = ({ table, data }) => {
    if (table === 'books') return data.title;
    if (table === 'loans') return `loan ${data.loan_id}, copy ${data.copy_id}, ${data.returned_at ? 'returned' : `due ${data.due_date}`}`;
    return `loan ${data.loan_id}, ${formatMoney(Number(data.amount))}${data.paid_at ? ', paid' : ''}`;
};

/** What changed between two answers: { loans: '+1', books: 'updated' }. */
const findChanges = (before, after) => {
    if (!before) return {};
    const changes = {};
    const lastSeen = before.audit[0]?.id ?? 0;
    after.audit.filter((a) => a.id > lastSeen).forEach((a) => { changes[a.table] = 'updated'; });
    after.tables.forEach((t) => {
        const diff = t.rows - (before.tables.find((b) => b.name === t.name)?.rows ?? 0);
        if (diff) changes[t.name] = diff > 0 ? `+${diff}` : `−${-diff}`;
    });
    return changes;
};

const Diagram = ({ tables, constraints, changes }) => {
    const box = useRef(null);
    const [lines, setLines] = useState([]);
    const [active, setActive] = useState(null);

    const foreignKeys = constraints.filter((c) => c.type === 'f');
    const placed = new Set(COLUMNS.flat());
    const columns = COLUMNS.map((names, i) => [
        ...names.map((n) => tables.find((t) => t.name === n)).filter(Boolean),
        ...(i === COLUMNS.length - 1 ? tables.filter((t) => !placed.has(t.name)) : [])
    ]);
    const touches = (fk) => fk.table === active || fk.references === active;
    const related = new Set(foreignKeys.filter(touches).flatMap((fk) => [fk.table, fk.references]));
    const hasKey = (table, column, type) => constraints.some((c) => c.type === type && c.table === table && c.columns.includes(column));

    useLayoutEffect(() => {
        const measure = () => {
            const origin = box.current.getBoundingClientRect();
            const rect = (key) => {
                const r = box.current.querySelector(`[data-key="${key}"]`).getBoundingClientRect();
                return { left: r.left - origin.left, right: r.right - origin.left, y: r.top - origin.top + r.height / 2 };
            };
            setLines(constraints.filter((c) => c.type === 'f').map((fk) => {
                const from = rect(`${fk.table}.${fk.columns[0]}`);
                const parentKey = fk.definition.match(/REFERENCES \w+\((\w+)/)[1];
                const to = rect(`${fk.references}.${parentKey}`);
                let path;
                if (Math.abs(from.left - to.left) < 10) {
                    path = `M${from.right} ${from.y}C${from.right + 34} ${from.y} ${to.right + 34} ${to.y} ${to.right} ${to.y}`;
                } else {
                    const [a, b] = from.left > to.left ? [from.left, to.right] : [from.right, to.left];
                    const mid = (a + b) / 2;
                    path = `M${a} ${from.y}C${mid} ${from.y} ${mid} ${to.y} ${b} ${to.y}`;
                }
                return { ...fk, path };
            }));
        };
        const observer = new ResizeObserver(measure);
        observer.observe(box.current);
        return () => observer.disconnect();
    }, [constraints]);

    return (
        <div className={active ? 'diagram focused' : 'diagram'} ref={box} onPointerLeave={() => setActive(null)}>
            <svg aria-hidden="true">
                {lines.map((l) => (
                    <motion.path key={`${l.table}.${l.columns[0]}`} d={l.path} className={active && touches(l) ? 'on' : ''}
                        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, delay: 0.3 }} />
                ))}
            </svg>
            {columns.map((column, i) => (
                <div className="diagram-col" key={i}>
                    {column.map((t) => (
                        <section key={t.name} tabIndex={0} aria-label={`Table ${t.name}`}
                            className={`table-card${t.name === active || related.has(t.name) ? ' on' : ''}${changes[t.name] ? ' changed' : ''}`}
                            onPointerEnter={() => setActive(t.name)} onFocus={() => setActive(t.name)} onBlur={() => setActive(null)}>
                            <h3>{t.name}<small>{changes[t.name] && <b>{changes[t.name]}</b>}{plural(t.rows, 'row')}</small></h3>
                            <ul>
                                {t.columns.map((c) => {
                                    const pk = hasKey(t.name, c.name, 'p');
                                    const fk = hasKey(t.name, c.name, 'f');
                                    return (
                                        <li key={c.name} data-key={`${t.name}.${c.name}`} title={c.type + (c.required ? ', required' : '')}>
                                            <span className={pk ? 'pk' : ''}>{c.name}</span>
                                            {pk && <abbr title="Primary key"><KeyRound size={13} />PK</abbr>}
                                            {fk && <abbr title="Foreign key"><Link2 size={13} />FK</abbr>}
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    ))}
                </div>
            ))}
        </div>
    );
};

export default function Database() {
    const { data, error } = useFetch('/reports/schema', { every: 4000 });
    // Compare each answer with the one before. A highlight lasts until the next answer.
    const [seen, setSeen] = useState(null);
    const [changes, setChanges] = useState({});
    if (data && data !== seen) {
        setSeen(data);
        setChanges(findChanges(seen, data));
    }
    const count = (type) => data.constraints.filter((c) => c.type === type).length;

    return (
        <>
            <h1>Database</h1>
            {error && <p className="error" role="alert">{error}</p>}
            {data && (
                <>
                    <p className="lede">
                        Read live from PostgreSQL {data.version}: {data.tables.length} tables, {count('p')} primary keys, {count('f')} foreign
                        keys, {count('u')} unique and {count('c')} check constraints. Point at a table to trace its
                        relationships. The counts update by themselves.
                    </p>
                    <Diagram tables={data.tables} constraints={data.constraints} changes={changes} />
                    <p className="sr" role="status">{Object.entries(changes).map(([table, change]) => `${table} ${change}`).join(', ')}</p>
                    <div className="split">
                        <section className="card">
                            <h2>Audit log</h2>
                            <p className="hint">Written by database triggers on every change to books, loans and fines.</p>
                            <ul className="rows">
                                {data.audit.map((a) => (
                                    <motion.li key={a.id} layout="position" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                                        <div><strong>{a.operation.toLowerCase()} {a.table}</strong><span>{describe(a)}</span></div>
                                        <time dateTime={a.changedAt}>{timeFormat.format(new Date(a.changedAt))}</time>
                                    </motion.li>
                                ))}
                            </ul>
                        </section>
                        <section className="card">
                            <h2>Other objects</h2>
                            {KINDS.map(([kind, label]) => (
                                <div key={kind} className="objects">
                                    <h3>{label}</h3>
                                    <ul>
                                        {data.objects.filter((o) => o.kind === kind).map((o) => (
                                            <li key={o.name}>{o.name}{o.detail && <small> on {o.detail}</small>}</li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </section>
                    </div>
                </>
            )}
        </>
    );
}
