import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import AuthContext from '../context/AuthContext';

const Transactions = () => {
    const { user } = useContext(AuthContext);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchTransactions();
    }, []);

    const fetchTransactions = async () => {
        try {
            const res = await axios.get('/api/transactions');
            setTransactions(res.data);
        } catch (err) {
            console.error('Failed to fetch transactions', err);
        } finally {
            setLoading(false);
        }
    };

    if (!user || user.role !== 'admin') {
        return <div>Access Denied</div>;
    }

    if (loading) return <div>Loading...</div>;

    return (
        <div className="transactions-container">
            <h2>Transaction Records</h2>
            <table className="transactions-table">
                <thead>
                    <tr>
                        <th>Member</th>
                        <th>Book</th>
                        <th>Borrowed Date</th>
                        <th>Due Date</th>
                        <th>Status</th>
                        <th>Fines</th>
                    </tr>
                </thead>
                <tbody>
                    {transactions.map(t => (
                        <tr key={t._id}>
                            <td>{t.user?.name || 'Unknown'}</td>
                            <td>{t.book?.title || 'Unknown'}</td>
                            <td>{new Date(t.borrowDate).toLocaleDateString()}</td>
                            <td>{new Date(t.dueDate).toLocaleDateString()}</td>
                            <td className={`status-${t.status}`}>{t.status}</td>
                            <td>${t.fineAmount || 0}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default Transactions;
