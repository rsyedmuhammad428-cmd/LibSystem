import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import useFetch from '../lib/useFetch';
import api, { errorMessage } from '../api/axios';
import AuthContext from '../context/AuthContext';
import ToastContext from '../context/ToastContext';
import CountUp from '../components/CountUp';
import { formatDate, formatMoney, plural } from '../lib/format';

const STATS = [
    ['titles', 'Titles'], ['totalCopies', 'Copies'], ['onLoan', 'On loan'], ['members', 'Members'],
    ['unpaidFines', 'Unpaid fines', formatMoney]
];

export default function Dashboard() {
    const { user } = useContext(AuthContext);
    const toast = useContext(ToastContext);
    const stats = useFetch('/reports/inventory');
    const overdue = useFetch('/reports/overdue');
    const popular = useFetch('/reports/most-borrowed');
    const [returning, setReturning] = useState(null);
    const error = stats.error || overdue.error || popular.error;
    const most = popular.data?.[0]?.loans;

    const takeBack = async (loan) => {
        setReturning(loan.id);
        try {
            const { data } = await api.post(`/transactions/return/${loan.id}`);
            toast(`“${loan.title}” returned. Fine: ${formatMoney(data.fineAmount)}`);
            overdue.reload();
            stats.reload();
        } catch (err) {
            toast(errorMessage(err), 'bad');
        } finally {
            setReturning(null);
        }
    };

    return (
        <>
            <h1>Hello, {user?.name.split(' ')[0]}</h1>
            {error && <p className="error" role="alert">{error}</p>}

            <dl className="stats">
                {STATS.map(([key, label, format], i) => (
                    <motion.div key={key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                        <dt>{label}</dt>
                        <dd>{stats.data ? <CountUp value={stats.data[key]} format={format} /> : '–'}</dd>
                    </motion.div>
                ))}
            </dl>

            <div className="split">
                <section className="card">
                    <h2>Overdue</h2>
                    {overdue.data?.length === 0 && <p className="empty">Nothing is overdue.</p>}
                    <ul className="rows">
                        <AnimatePresence>
                            {overdue.data?.map((loan) => (
                                <motion.li key={loan.id} layout exit={{ opacity: 0, x: 60 }}>
                                    <div>
                                        <strong>{loan.title}</strong>
                                        <span>{loan.memberName}, due {formatDate(loan.dueDate)}</span>
                                    </div>
                                    <span className="late">{plural(loan.daysOverdue, 'day')} late</span>
                                    <button type="button" className="btn quiet" disabled={returning === loan.id} onClick={() => takeBack(loan)}>Return</button>
                                </motion.li>
                            ))}
                        </AnimatePresence>
                    </ul>
                </section>

                <section className="card">
                    <h2>Most borrowed</h2>
                    {popular.data?.length === 0 && <p className="empty">No loans yet. <Link to="/catalogue">Issue a book from the catalogue</Link>.</p>}
                    <ol className="bars">
                        {popular.data?.map((book, i) => (
                            <li key={book.id} title={`${book.title}: ${plural(book.loans, 'loan')}`}>
                                <span className="bar-label">{book.title}</span>
                                <span className="bar-track">
                                    <motion.span className="bar" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
                                        style={{ width: `${(book.loans / most) * 100}%` }}
                                        transition={{ delay: 0.2 + i * 0.07, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} />
                                </span>
                                <span className="bar-value">{book.loans}</span>
                            </li>
                        ))}
                    </ol>
                </section>
            </div>
        </>
    );
}
