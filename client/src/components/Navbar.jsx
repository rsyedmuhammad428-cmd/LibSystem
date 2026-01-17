import { useContext } from 'react';
import { Link } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

const Navbar = () => {
    const { user, logout } = useContext(AuthContext);

    return (
        <nav className="navbar">
            <div className="nav-brand">
                <Link to="/">LibraSys</Link>
            </div>
            <div className="nav-links">
                {user ? (
                    <>
                        <span className="nav-greeting">Hi, {user.name}</span>
                        <Link to="/" className="nav-link">Dashboard</Link>
                        <Link to="/add-book" className="nav-link">Add Book</Link>
                        <Link to="/transactions" className="nav-link">Transactions</Link>
                        <button onClick={logout} className="btn-logout">Logout</button>
                    </>
                ) : (
                    <>
                        <Link to="/login">Login</Link>
                        <Link to="/register">Register</Link>
                    </>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
