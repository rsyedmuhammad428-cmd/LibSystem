import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import useFetch from '../lib/useFetch';
import AuthContext from '../context/AuthContext';
import CountUp from '../components/CountUp';
import LoanStatus from '../components/LoanStatus';
import { formatDate, formatMoney } from '../lib/format';

export default function MyBooks() {
    const { user } = useContext(AuthContext);
    const { data: stats } = useFetch('/reports/my-stats');
    const { data: loans, error } = useFetch('/users/profile/books');

    return (
        <>
            <h1>Hello, {user?.name.split(' ')[0]}</h1>
            <dl className="stats">
                <div><dt>On loan to you</dt><dd>{stats ? <CountUp value={stats.currentLoans} /> : '–'}</dd></div>
                <div><dt>Overdue</dt><dd>{stats ? <CountUp value={stats.overdue} /> : '–'}</dd></div>
                <div><dt>Borrowed so far</dt><dd>{stats ? <CountUp value={stats.totalBorrowed} /> : '–'}</dd></div>
                <div><dt>Fines to pay</dt><dd>{stats ? <CountUp value={stats.unpaidFines} format={formatMoney} /> : '–'}</dd></div>
                <div><dt>You read most</dt><dd className="words">{stats?.favouriteCategory || '–'}</dd></div>
            </dl>
            {error && <p className="error" role="alert">{error}</p>}
            <section className="card">
                <h2>Your loans</h2>
                {loans?.length === 0 && <p className="empty">You haven’t borrowed anything yet. <Link to="/catalogue">Find a book in the catalogue</Link>.</p>}
                <ul className="rows">
                    {loans?.map((loan, i) => (
                        <motion.li key={loan.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.05 }}>
                            <div>
                                <strong>{loan.title}</strong>
                                <span>{loan.returnedAt ? `Returned ${formatDate(loan.returnedAt)}` : `Due ${formatDate(loan.dueDate)}`}
                                    {loan.fineAmount > 0 && `, fine ${formatMoney(loan.fineAmount)} (${loan.finePaidAt ? 'paid' : 'unpaid'})`}</span>
                            </div>
                            <LoanStatus loan={loan} />
                        </motion.li>
                    ))}
                </ul>
            </section>
        </>
    );
}
