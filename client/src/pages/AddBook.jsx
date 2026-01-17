import { useState, useContext } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

const AddBook = () => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        title: '',
        author: '',
        genre: '',
        publishedYear: '',
        copiesAvailable: ''
    });
    const [error, setError] = useState('');

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('/api/books', formData);
            alert('Book added successfully!');
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to add book');
        }
    };

    if (!user || user.role !== 'admin') {
        return <div>Access Denied</div>;
    }

    return (
        <div className="form-container">
            <h2>Add New Book</h2>
            {error && <div className="error-message">{error}</div>}
            <form onSubmit={handleSubmit} className="auth-form">
                <input
                    type="text"
                    name="title"
                    placeholder="Book Title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                />
                <input
                    type="text"
                    name="author"
                    placeholder="Author"
                    value={formData.author}
                    onChange={handleChange}
                    required
                />
                <input
                    type="text"
                    name="genre"
                    placeholder="Genre"
                    value={formData.genre}
                    onChange={handleChange}
                    required
                />
                <input
                    type="number"
                    name="publishedYear"
                    placeholder="Published Year"
                    value={formData.publishedYear}
                    onChange={handleChange}
                    required
                />
                <input
                    type="number"
                    name="copiesAvailable"
                    placeholder="Number of Copies"
                    value={formData.copiesAvailable}
                    onChange={handleChange}
                    required
                />
                <button type="submit">Add Book</button>
            </form>
        </div>
    );
};

export default AddBook;
