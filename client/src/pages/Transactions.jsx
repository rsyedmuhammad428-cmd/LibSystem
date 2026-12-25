import { useContext, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Trash2 } from 'lucide-react';
import useFetch from '../lib/useFetch';
import api, { errorMessage } from '../api/axios';
import ToastContext from '../context/ToastContext';
import FormModal from '../components/FormModal';
import LoanStatus from '../components/LoanStatus';
import { formatDate, formatMoney } from '../lib/format';

const FILTERS = [['all', 'All'], ['issued', 'On loan'], ['overdue', 'Overdue'], ['returned', 'Returned']];

export default function Transactions() {
    const toast = useContext(ToastContext);
    const { data: loans, error, reload } = useFetch('/transactions');
    const [filter, setFilter] = useState('all');
    const [removing, setRemoving] = useState(null);
    const [busy, setBusy] = useState(null);
    const shown = loans?.filter((l) => filter === 'all' || l.status === filter);

    const act = async (loan, action, message) => {
        setBusy(loan.id);
        try {
            const { data } = await api.post(`/transactions/${action}/${loan.id}`);
            toast(message(data));
            reload();
        } catch (err) {
            toast(errorMessage(err), 'bad');
        } finally {
            setBusy(null);
        }
    };

    return (
        <>
            <h1>Loans</h1>
            <div className="segments" role="group" aria-label="Show loans">
                {FILTERS.map(([key, label]) => (
                    <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                        {filter === key && <motion.span layoutId="segment" className="segment-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                        <span>{label} {loans && <small>{key === 'all' ? loans.length : loans.filter((l) => l.status === key).length}</small>}</span>
                    </button>
                ))}
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            {shown?.length === 0 && <p className="empty">No loans here.</p>}
            {shown?.length > 0 && (
                <div className="table-wrap">
                    <table>
                        <thead><tr><th>Book</th><th>Member</th><th>Issued</th><th>Due</th><th>Status</th><th className="num">Fine</th><th><span className="sr">Actions</span></th></tr></thead>
                        <tbody>
                            {shown.map((loan) => (
                                <motion.tr key={loan.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                    <td><strong>{loan.title}</strong><small>Copy {loan.copyNo}</small></td>
                                    <td>{loan.memberName}<small>{loan.memberEmail}</small></td>
                                    <td>{formatDate(loan.issuedAt)}</td>
                                    <td>{formatDate(loan.dueDate)}</td>
                                    <td><LoanStatus loan={loan} /></td>
                                    <td className="num">{loan.fineAmount ? <>{formatMoney(loan.fineAmount)}<small>{loan.finePaidAt ? 'Paid' : 'Unpaid'}</small></> : '–'}</td>
                                    <td className="actions">
                                        {!loan.returnedAt && (
                                            <button type="button" className="btn quiet" disabled={busy === loan.id}
                                                onClick={() => act(loan, 'return', (l) => `“${l.title}” returned${l.fineAmount ? `. Fine: ${formatMoney(l.fineAmount)}` : ''}`)}>Return</button>
                                        )}
                                        {loan.fineAmount > 0 && !loan.finePaidAt && (
                                            <button type="button" className="btn quiet" disabled={busy === loan.id}
                                                onClick={() => act(loan, 'pay', (l) => `Fine of ${formatMoney(l.fineAmount)} marked as paid`)}>Mark paid</button>
                                        )}
                                        <button type="button" className="icon-btn" aria-label={`Delete the loan of ${loan.title} to ${loan.memberName}`} title="Delete record" onClick={() => setRemoving(loan)}><Trash2 size={18} /></button>
                                    </td>
                                </motion.tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <AnimatePresence>
                {removing && (
                    <FormModal title="Delete this loan record?" action="Delete record" danger onClose={() => setRemoving(null)}
                        onSubmit={async () => {
                            await api.delete(`/transactions/${removing.id}`);
                            setRemoving(null);
                            toast('Loan record deleted');
                            reload();
                        }}>
                        <p>The record of {removing.memberName} borrowing “{removing.title}” will be removed, with any fine.
                            {!removing.returnedAt && ' The copy will count as back on the shelf.'}</p>
                    </FormModal>
                )}
            </AnimatePresence>
        </>
    );
}
