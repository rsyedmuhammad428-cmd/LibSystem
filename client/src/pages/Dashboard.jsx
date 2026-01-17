import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import AuthContext from '../context/AuthContext';

const Dashboard = () => {
    const { user } = useContext(AuthContext);
    const [books, setBooks] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchBooks();
        if (user.role === 'admin') {
            fetchStats();
        }
    }, [user]);

    const fetchBooks = async () => {
        try {
            const res = await axios.get('/api/books');
            setBooks(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const res = await axios.get('/api/reports/inventory');
            setStats(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const deleteBook = async (id) => {
        if (!confirm('Are you sure?')) return;
        try {
            await axios.delete(`/api/books/${id}`);
            fetchBooks();
        } catch (err) {
            alert('Failed to delete book');
        }
    };

    if (loading) return <div>Loading...</div>;

    return (
        <div className="dashboard">
            <h1>Library Dashboard</h1>

            {user.role === 'admin' && stats && (
                <div className="stats-container">
                    <div className="stat-card">
                        <h3>Unique Titles</h3>
                        <p>{stats.totalBookTitles}</p>
                    </div>
                    <div className="stat-card">
                        <h3>Total Copies</h3>
                        <p>{stats.totalCopies}</p>
                    </div>
                    <div className="stat-card">
                        <h3>Borrowed</h3>
                        <p>{stats.borrowedCopies}</p>
                    </div>
                </div>
            )}

            <div className="books-grid">
                {books.map(book => (
                    <div key={book._id} className="book-card">
                        <h3>{book.title}</h3>
                        <p>Author: {book.author}</p>
                        <p>Genre: {book.genre}</p>
                        <div className={`status ${book.copiesAvailable > 0 ? 'available' : 'unavailable'}`}>
                            {book.copiesAvailable} Available
                        </div>
                        {user.role === 'admin' && (
                            <button className="btn-danger" onClick={() => deleteBook(book._id)}>Delete</button>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Dashboard;
