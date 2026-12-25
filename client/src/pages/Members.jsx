import { useContext, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { UserPlus } from 'lucide-react';
import useFetch from '../lib/useFetch';
import api from '../api/axios';
import ToastContext from '../context/ToastContext';
import Field from '../components/Field';
import FormModal from '../components/FormModal';
import { formatDate, formatMoney } from '../lib/format';

export default function Members() {
    const toast = useContext(ToastContext);
    const { data: users, error, reload } = useFetch('/users');
    const [adding, setAdding] = useState(false);

    const add = async (form) => {
        const { data } = await api.post('/users', form);
        setAdding(false);
        toast(`${data.name} added`);
        reload();
    };

    return (
        <>
            <div className="page-head">
                <h1>Members</h1>
                <button type="button" className="btn" onClick={() => setAdding(true)}><UserPlus size={18} />Add member</button>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            {users && (
                <div className="table-wrap">
                    <table>
                        <thead><tr><th>Name</th><th>Contact</th><th>Joined</th><th className="num">On loan</th><th className="num">All loans</th><th className="num">Unpaid fines</th></tr></thead>
                        <tbody>
                            {users.map((u, i) => (
                                <motion.tr key={u.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 12) * 0.04 }}>
                                    <td><strong>{u.name}</strong><small>{u.email}{u.role === 'admin' && ', librarian'}</small></td>
                                    <td>{u.contact || '–'}</td>
                                    <td>{formatDate(u.createdAt)}</td>
                                    <td className="num">{u.openLoans}</td>
                                    <td className="num">{u.totalLoans}</td>
                                    <td className="num">{u.unpaidFines ? formatMoney(u.unpaidFines) : '–'}</td>
                                </motion.tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <AnimatePresence>
                {adding && (
                    <FormModal title="Add a member" action="Add member" onSubmit={add} onClose={() => setAdding(false)}>
                        <Field label="Full name" name="name" maxLength={120} autoComplete="off" required autoFocus />
                        <Field label="Email" name="email" type="email" autoComplete="off" required />
                        <Field label="Password" hint="(at least 8 characters)" name="password" type="password" minLength={8} autoComplete="new-password" required />
                        <Field label="Contact number" hint="(optional)" name="contact" type="tel" maxLength={40} autoComplete="off" />
                    </FormModal>
                )}
            </AnimatePresence>
        </>
    );
}
